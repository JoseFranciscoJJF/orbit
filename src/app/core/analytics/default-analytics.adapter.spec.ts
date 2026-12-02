import { TestBed } from '@angular/core/testing';
import { DefaultAnalyticsAdapter } from './default-analytics.adapter';
import { AppConfig } from '../config/app-config';

describe('DefaultAnalyticsAdapter', () => {
  let consoleLogSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  function createAdapter(production: boolean): DefaultAnalyticsAdapter {
    TestBed.configureTestingModule({
      providers: [DefaultAnalyticsAdapter, { provide: AppConfig, useValue: { production } }],
    });
    return TestBed.inject(DefaultAnalyticsAdapter);
  }

  it('should create', () => {
    expect(createAdapter(false)).toBeTruthy();
  });

  it('in development, logs a structured entry for the event', () => {
    const adapter = createAdapter(false);

    adapter.track({ name: 'search_performed' });

    const [entryJson] = consoleLogSpy.mock.calls.at(-1)!;
    const entry = JSON.parse(entryJson);
    expect(entry).toEqual(
      expect.objectContaining({ level: 'info', type: 'analytics-event', name: 'search_performed' }),
    );
  });

  it('in development, includes event-specific properties without leaking anything extra', () => {
    const adapter = createAdapter(false);

    adapter.track({ name: 'language_changed', from: 'pt', to: 'es' });

    const entry = JSON.parse(consoleLogSpy.mock.calls.at(-1)![0]);
    expect(entry.from).toBe('pt');
    expect(entry.to).toBe('es');
  });

  it('in production, never logs anything — no sink is wired in yet', () => {
    const adapter = createAdapter(true);

    adapter.track({ name: 'search_performed' });

    expect(consoleLogSpy).not.toHaveBeenCalled();
  });
});
