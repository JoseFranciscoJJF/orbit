// worker/src/nasa/nasa-apod.client.ts
var APOD_BASE = "https://science.nasa.gov/wp-json/wp/v2/apod-basic";
function toShortDate(isoDate) {
  const [year, month, day] = isoDate.split("-");
  return year.slice(2) + month + day;
}
function htmlToPlainText(html) {
  return html.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, "").replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&#8217;|&rsquo;/gi, "\u2019").replace(/&#8216;|&lsquo;/gi, "\u2018").replace(/&#8220;|&ldquo;/gi, "\u201C").replace(/&#8221;|&rdquo;/gi, "\u201D").replace(/&#8211;|&ndash;/gi, "\u2013").replace(/&#8212;|&mdash;/gi, "\u2014").replace(/^\s*Explanation:\s*/i, "").replace(/\s+/g, " ").trim();
}
function mapEntryToApodDto(entry) {
  const isImage = entry.media_type === "image";
  return {
    date: entry.date,
    title: entry.title,
    explanation: htmlToPlainText(entry.explanation),
    url: isImage ? entry.hdurl ?? entry.url : entry.url,
    hdurl: void 0,
    media_type: entry.media_type,
    copyright: entry.credit ? htmlToPlainText(entry.credit) : entry.copyright ? htmlToPlainText(entry.copyright) : void 0,
    source_url: entry.url,
    service_version: "v1"
  };
}
async function fetchApod(_env, date) {
  const url = new URL(APOD_BASE);
  if (date) {
    const shortDate = toShortDate(date);
    url.searchParams.set("date_from", shortDate);
    url.searchParams.set("date_to", shortDate);
  }
  const response = await fetch(url.toString());
  if (!response.ok) {
    throw Object.assign(new Error("NASA APOD request failed"), { status: response.status });
  }
  const entries = await response.json();
  const entry = entries[0];
  if (!entry) {
    throw Object.assign(new Error("No APOD entry found for date"), { status: 404 });
  }
  return mapEntryToApodDto(entry);
}

// worker/src/lib/error.ts
function errorResponse(status, code, title, message, traceId) {
  const body = {
    type: `https://orbit.app/errors/${code.toLowerCase().replace(/_/g, "-")}`,
    title,
    status,
    code,
    message,
    traceId
  };
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/problem+json" }
  });
}

// worker/src/lib/logger.ts
function logRequest(entry) {
  const level = entry.status >= 500 ? "error" : entry.status >= 400 ? "warn" : "info";
  console.log(JSON.stringify({ level, type: "request", ...entry }));
}
function logProviderError(provider, traceId, err) {
  const status = err?.status;
  const message = err instanceof Error ? err.message : "Unknown error";
  console.error(JSON.stringify({ level: "error", type: "provider-error", traceId, provider, status, message }));
}

// worker/src/routes/apod.ts
async function handleApod(env, url, traceId) {
  const date = url.searchParams.get("date") ?? void 0;
  if (date !== void 0 && !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return errorResponse(400, "INVALID_DATE", "Invalid date format", "Date must be YYYY-MM-DD", traceId);
  }
  try {
    const apod = await fetchApod(env, date);
    const maxAge = date ? 86400 : 3600;
    return new Response(JSON.stringify(apod), {
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": `public, max-age=${maxAge}, s-maxage=${maxAge}`
      }
    });
  } catch (err) {
    logProviderError("nasa-apod", traceId, err);
    const status = err.status;
    if (status === 429) return errorResponse(429, "PROVIDER_RATE_LIMITED", "Rate limited", "NASA API rate limit exceeded", traceId);
    if (status === 404) return errorResponse(404, "PROVIDER_NOT_FOUND", "Not found", "No observation found for this date", traceId);
    return errorResponse(503, "PROVIDER_UNAVAILABLE", "Provider unavailable", "NASA APOD is currently unavailable", traceId);
  }
}

// worker/src/nasa/nasa-neo.client.ts
function sanitizeNeoObject(raw) {
  return {
    id: raw.id,
    name: raw.name,
    absolute_magnitude_h: raw.absolute_magnitude_h,
    estimated_diameter: raw.estimated_diameter,
    is_potentially_hazardous_asteroid: raw.is_potentially_hazardous_asteroid,
    is_sentry_object: raw.is_sentry_object,
    close_approach_data: raw.close_approach_data
  };
}
async function fetchNeoFeed(env, start, end) {
  const url = new URL("https://api.nasa.gov/neo/rest/v1/feed");
  url.searchParams.set("api_key", env.NASA_API_KEY);
  url.searchParams.set("start_date", start);
  url.searchParams.set("end_date", end);
  const response = await fetch(url.toString());
  if (!response.ok) {
    throw Object.assign(new Error("NASA NeoWs feed request failed"), { status: response.status });
  }
  const raw = await response.json();
  const near_earth_objects = {};
  for (const [date, objects] of Object.entries(raw.near_earth_objects)) {
    near_earth_objects[date] = objects.map(sanitizeNeoObject);
  }
  return { near_earth_objects, element_count: raw.element_count };
}
async function fetchNeoById(env, id) {
  const url = new URL(`https://api.nasa.gov/neo/rest/v1/neo/${encodeURIComponent(id)}`);
  url.searchParams.set("api_key", env.NASA_API_KEY);
  const response = await fetch(url.toString());
  if (!response.ok) {
    throw Object.assign(new Error("NASA NeoWs lookup request failed"), { status: response.status });
  }
  return sanitizeNeoObject(await response.json());
}

// worker/src/routes/neo.ts
async function handleNeo(env, url, pathname, traceId) {
  try {
    if (pathname === "/neo/feed" || pathname === "/neo/approaches") {
      const start = url.searchParams.get("start");
      const end = url.searchParams.get("end");
      if (!start || !end) {
        return errorResponse(400, "MISSING_PARAMS", "Missing parameters", "start and end query params are required", traceId);
      }
      const feed = await fetchNeoFeed(env, start, end);
      return new Response(JSON.stringify(feed), {
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "public, max-age=900, s-maxage=900"
        }
      });
    }
    const idMatch = pathname.match(/^\/neo\/([^/]+)$/);
    if (idMatch) {
      const neo = await fetchNeoById(env, idMatch[1]);
      return new Response(JSON.stringify(neo), {
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "public, max-age=3600, s-maxage=3600"
        }
      });
    }
    return errorResponse(404, "NOT_FOUND", "Not found", `Unknown NEO path: ${pathname}`, traceId);
  } catch (err) {
    logProviderError("nasa-neo", traceId, err);
    const status = err.status;
    if (status === 429) return errorResponse(429, "PROVIDER_RATE_LIMITED", "Rate limited", "NASA API rate limit exceeded", traceId);
    if (status === 404) return errorResponse(404, "PROVIDER_NOT_FOUND", "Not found", "NEO not found", traceId);
    return errorResponse(503, "PROVIDER_UNAVAILABLE", "Provider unavailable", "NASA NeoWs is currently unavailable", traceId);
  }
}

// worker/src/nasa/nasa-image-library.client.ts
var SEARCH_BASE = "https://images-api.nasa.gov/search";
var ASSET_BASE = "https://images-api.nasa.gov/asset";
var PAGE_SIZE = 100;
async function searchImagesByTopic(_env, query, page) {
  const url = new URL(SEARCH_BASE);
  url.searchParams.set("q", query);
  url.searchParams.set("media_type", "image");
  url.searchParams.set("page", String(page));
  url.searchParams.set("page_size", String(PAGE_SIZE));
  const response = await fetch(url.toString());
  if (!response.ok) {
    throw Object.assign(new Error("NASA Image Library search request failed"), { status: response.status });
  }
  const body = await response.json();
  const items = body.collection.items.filter((item) => item.data[0]?.nasa_id).map((item) => {
    const data = item.data[0];
    const thumbnail = item.links?.find((link) => link.rel === "preview")?.href ?? item.links?.[0]?.href;
    return {
      nasaId: data.nasa_id,
      title: data.title ?? "",
      description: data.description,
      thumbnailUrl: thumbnail ?? "",
      sourceUrl: `https://images.nasa.gov/details/${encodeURIComponent(data.nasa_id)}`
    };
  }).filter((item) => item.thumbnailUrl);
  const seenSoFar = page * PAGE_SIZE;
  return { items, hasMore: seenSoFar < body.collection.metadata.total_hits };
}
var RENDITION_PREFERENCE = ["~orig", "~large", "~medium", "~small", "~thumb"];
async function getFullImageUrl(_env, nasaId) {
  const response = await fetch(`${ASSET_BASE}/${encodeURIComponent(nasaId)}`);
  if (!response.ok) {
    throw Object.assign(new Error("NASA Image Library asset request failed"), { status: response.status });
  }
  const body = await response.json();
  const hrefs = body.collection.items.map((item) => item.href);
  if (hrefs.length === 0) {
    throw Object.assign(new Error("No asset renditions found"), { status: 404 });
  }
  for (const suffix of RENDITION_PREFERENCE) {
    const match = hrefs.find((href) => href.includes(suffix));
    if (match) return match;
  }
  return hrefs[0];
}

// worker/src/nasa/image-topic-queries.ts
var IMAGE_TOPIC_QUERIES = {
  moon: "moon lunar surface",
  mars: "mars rover surface",
  sun: "sun solar flare corona",
  aurora: "aurora borealis northern lights",
  jupiter: "jupiter great red spot",
  venus: "venus planet surface",
  "milky-way": "milky way galaxy night sky"
};
function isKnownTopic(topic) {
  return topic in IMAGE_TOPIC_QUERIES;
}

// worker/src/routes/images.ts
async function handleImages(env, url, pathname, traceId) {
  try {
    if (pathname === "/images") {
      const topic = url.searchParams.get("topic");
      if (!topic || !isKnownTopic(topic)) {
        return errorResponse(400, "INVALID_TOPIC", "Invalid topic", `Unknown topic: ${topic ?? "(missing)"}`, traceId);
      }
      const page = Number(url.searchParams.get("page") ?? "1") || 1;
      const result = await searchImagesByTopic(env, IMAGE_TOPIC_QUERIES[topic], page);
      return new Response(JSON.stringify(result), {
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "public, max-age=3600, s-maxage=3600"
        }
      });
    }
    const assetMatch = pathname.match(/^\/images\/([^/]+)\/asset$/);
    if (assetMatch) {
      const fullImageUrl = await getFullImageUrl(env, assetMatch[1]);
      return new Response(JSON.stringify({ fullImageUrl }), {
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "public, max-age=3600, s-maxage=3600"
        }
      });
    }
    return errorResponse(404, "NOT_FOUND", "Not found", `Unknown images path: ${pathname}`, traceId);
  } catch (err) {
    logProviderError("nasa-image-library", traceId, err);
    const status = err.status;
    if (status === 429) return errorResponse(429, "PROVIDER_RATE_LIMITED", "Rate limited", "NASA Image Library rate limit exceeded", traceId);
    if (status === 404) return errorResponse(404, "PROVIDER_NOT_FOUND", "Not found", "No asset found for this image", traceId);
    return errorResponse(503, "PROVIDER_UNAVAILABLE", "Provider unavailable", "NASA Image Library is currently unavailable", traceId);
  }
}

// worker/src/nasa/mymemory-translator.client.ts
var TRANSLATE_BASE = "https://api.mymemory.translated.net/get";
var MAX_CHUNK_LENGTH = 450;
function splitIntoChunks(text) {
  const sentences = text.match(/[^.!?]+[.!?]+(?:\s+|$)|[^.!?]+$/g) ?? [text];
  const chunks = [];
  let current = "";
  for (const sentence of sentences) {
    if (current && current.length + sentence.length > MAX_CHUNK_LENGTH) {
      chunks.push(current.trim());
      current = "";
    }
    current += sentence;
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks.length > 0 ? chunks : [text];
}
async function translateChunk(env, text, targetLang) {
  const url = new URL(TRANSLATE_BASE);
  url.searchParams.set("q", text);
  url.searchParams.set("langpair", `en|${targetLang}`);
  if (env.TRANSLATOR_EMAIL) {
    url.searchParams.set("de", env.TRANSLATOR_EMAIL);
  }
  const response = await fetch(url.toString());
  if (!response.ok) {
    throw Object.assign(new Error("MyMemory request failed"), { status: response.status });
  }
  const body = await response.json();
  const translated = body.responseData?.translatedText;
  const status = Number(body.responseStatus);
  if (!translated || status !== 200 || translated.startsWith("MYMEMORY WARNING")) {
    throw Object.assign(new Error("MyMemory quota exceeded or translation failed"), { status: 429 });
  }
  return translated;
}
async function translateText(env, text, targetLang) {
  const chunks = splitIntoChunks(text);
  const translated = [];
  for (const chunk of chunks) {
    translated.push(await translateChunk(env, chunk, targetLang));
  }
  return translated.join(" ");
}

// worker/src/routes/translate.ts
var SUPPORTED_TARGETS = /* @__PURE__ */ new Set(["pt", "es"]);
var MAX_TEXT_LENGTH = 2e3;
async function handleTranslate(env, request, traceId) {
  let payload;
  try {
    payload = await request.json();
  } catch {
    return errorResponse(400, "INVALID_BODY", "Invalid body", "Request body must be JSON", traceId);
  }
  const { text, targetLang } = payload ?? {};
  if (typeof text !== "string" || !text.trim()) {
    return errorResponse(400, "MISSING_TEXT", "Missing text", 'A non-empty "text" field is required', traceId);
  }
  if (typeof targetLang !== "string" || !SUPPORTED_TARGETS.has(targetLang)) {
    return errorResponse(400, "INVALID_TARGET_LANG", "Invalid target language", `Unsupported targetLang: ${String(targetLang)}`, traceId);
  }
  if (text.length > MAX_TEXT_LENGTH) {
    return errorResponse(400, "TEXT_TOO_LONG", "Text too long", `Text exceeds ${MAX_TEXT_LENGTH} characters`, traceId);
  }
  try {
    const translatedText = await translateText(env, text, targetLang);
    return new Response(JSON.stringify({ translatedText }), {
      headers: { "Content-Type": "application/json" }
    });
  } catch (err) {
    logProviderError("mymemory-translator", traceId, err);
    const status = err.status;
    if (status === 429) {
      return errorResponse(429, "PROVIDER_RATE_LIMITED", "Rate limited", "Translation provider daily quota exceeded", traceId);
    }
    return errorResponse(503, "PROVIDER_UNAVAILABLE", "Provider unavailable", "Translation is currently unavailable", traceId);
  }
}

// worker/src/lib/cors.ts
var LOCALHOST_PATTERN = /^http:\/\/localhost(:\d+)?$/;
function corsHeaders(origin) {
  const allowed = origin && LOCALHOST_PATTERN.test(origin) ? origin : "http://localhost:4200";
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  };
}

// worker/src/lib/trace.ts
function generateTraceId() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

// worker/src/index.ts
var POST_ONLY_ROUTES = /* @__PURE__ */ new Set(["/translate"]);
async function handleOrbitApiRequest(request, env, pathname) {
  const traceId = generateTraceId();
  const origin = request.headers.get("Origin");
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders(origin) });
  }
  const expectedMethod = POST_ONLY_ROUTES.has(pathname) ? "POST" : "GET";
  if (request.method !== expectedMethod) {
    return withHeaders(
      errorResponse(405, "METHOD_NOT_ALLOWED", "Method not allowed", `Only ${expectedMethod} is supported for this path`, traceId),
      { ...corsHeaders(origin), "X-Request-ID": traceId }
    );
  }
  const url = new URL(request.url);
  const start = Date.now();
  let response;
  try {
    if (pathname === "/apod") {
      response = await handleApod(env, url, traceId);
    } else if (pathname.startsWith("/neo")) {
      response = await handleNeo(env, url, pathname, traceId);
    } else if (pathname.startsWith("/images")) {
      response = await handleImages(env, url, pathname, traceId);
    } else if (pathname === "/translate") {
      response = await handleTranslate(env, request, traceId);
    } else {
      response = errorResponse(404, "NOT_FOUND", "Not found", `Path ${pathname} not found`, traceId);
    }
  } catch (err) {
    logProviderError("router", traceId, err);
    response = errorResponse(500, "INTERNAL_ERROR", "Internal error", "An unexpected error occurred", traceId);
  }
  logRequest({ traceId, method: request.method, pathname, status: response.status, durationMs: Date.now() - start });
  return withHeaders(response, { ...corsHeaders(origin), "X-Request-ID": traceId });
}
function withHeaders(response, extra) {
  const headers = new Headers(response.headers);
  for (const [k, v] of Object.entries(extra)) headers.set(k, v);
  return new Response(response.body, { status: response.status, headers });
}

// worker/src/vercel-handler.ts
async function handler(req, res) {
  const env = {
    NASA_API_KEY: process.env.NASA_API_KEY ?? "",
    TRANSLATOR_EMAIL: process.env.TRANSLATOR_EMAIL
  };
  const host = req.headers.host ?? "localhost";
  const absoluteUrl = new URL(req.url ?? "/", `https://${host}`);
  const pathname = absoluteUrl.pathname.replace(/^\/api\/v1/, "") || "/";
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (typeof value === "string") headers.set(key, value);
    else if (Array.isArray(value)) headers.set(key, value.join(", "));
  }
  const hasBody = req.method !== "GET" && req.method !== "HEAD";
  const request = new Request(absoluteUrl, {
    method: req.method,
    headers,
    // Node's IncomingMessage is itself a readable stream — Request accepts it directly
    // as a body source on the Node.js runtime.
    body: hasBody ? req : void 0,
    duplex: hasBody ? "half" : void 0
  });
  const response = await handleOrbitApiRequest(request, env, pathname);
  res.statusCode = response.status;
  response.headers.forEach((value, key) => res.setHeader(key, value));
  const buffer = Buffer.from(await response.arrayBuffer());
  res.end(buffer);
}
export {
  handler as default
};
