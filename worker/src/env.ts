export interface Env {
  NASA_API_KEY: string;
  // Optional — raises MyMemory's free daily quota from 5,000 to 50,000 characters (no
  // card, no key, just a real email passed as the `de=` param). Works fine without it.
  TRANSLATOR_EMAIL?: string;
}
