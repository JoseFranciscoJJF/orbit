import { TestBed } from '@angular/core/testing';
import { GlobalErrorHandler } from './global-error-handler';
import { AppConfig } from '../config/app-config';

describe('GlobalErrorHandler', () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  function createHandler(production: boolean): GlobalErrorHandler {
    TestBed.configureTestingModule({
      providers: [GlobalErrorHandler, { provide: AppConfig, useValue: { production } }],
    });
    return TestBed.inject(GlobalErrorHandler);
  }

  it('should create', () => {
    expect(createHandler(false)).toBeTruthy();
  });

  it('in development, logs a structured entry plus the raw error for devtools inspection', () => {
    const handler = createHandler(false);
    const error = new Error('boom');

    handler.handleError(error);

    const [entryJson, rawError] = consoleErrorSpy.mock.calls.at(-1)!;
    const entry = JSON.parse(entryJson);
    expect(entry).toEqual(
      expect.objectContaining({ level: 'error', type: 'unhandled-error', environment: 'development' }),
    );
    expect(rawError).toBe(error);
  });

  it('in production, logs only the structured entry — never the raw error/stack (BR-027)', () => {
    const handler = createHandler(true);

    handler.handleError(new Error('boom with a stack trace'));

    const args = consoleErrorSpy.mock.calls.at(-1)!;
    expect(args.length).toBe(1);
    const entry = JSON.parse(args[0]);
    expect(entry).toEqual(
      expect.objectContaining({ level: 'error', type: 'unhandled-error', environment: 'production' }),
    );
  });
});
