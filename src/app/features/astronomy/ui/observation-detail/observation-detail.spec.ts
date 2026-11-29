import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ObservationDetail } from './observation-detail';
import { AstronomicalObservation } from '../../domain/astronomical-observation';
import { CalendarDate } from '../../../../shared/domain/calendar-date';
import { Instant } from '../../../../shared/domain/instant';
import { provideTranslocoTesting } from '../../../../../testing/provide-transloco-testing';

function makeObs(overrides: Partial<Parameters<typeof AstronomicalObservation.create>[0]> = {}) {
  return AstronomicalObservation.create({
    date: CalendarDate.fromString('2026-06-15'),
    title: 'Test Star',
    explanation: 'A distant star observed by the Hubble Space Telescope.',
    media: { type: 'image', url: 'https://example.com/star.jpg' },
    source: { provider: 'NASA', retrievedAt: Instant.now() },
    ...overrides,
  });
}

describe('ObservationDetail', () => {
  let fixture: ComponentFixture<ObservationDetail>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ObservationDetail],
      providers: [provideTranslocoTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(ObservationDetail);
    fixture.componentRef.setInput('obs', makeObs());
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('renders title', () => {
    fixture.detectChanges();
    const h1 = fixture.nativeElement.querySelector('h1');
    expect(h1?.textContent?.trim()).toBe('Test Star');
  });

  it('renders explanation', () => {
    fixture.detectChanges();
    const p = fixture.nativeElement.querySelector('.orbit-obs__explanation');
    expect(p?.textContent?.trim()).toContain('Hubble Space Telescope');
  });

  it('hides copyright when not provided', () => {
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.orbit-obs__provenance')).toBeNull();
  });

  it('renders copyright when provided', () => {
    fixture.componentRef.setInput('obs', makeObs({ source: { provider: 'NASA', copyright: 'Jane Doe', retrievedAt: Instant.now() } }));
    fixture.detectChanges();
    const footer = fixture.nativeElement.querySelector('.orbit-obs__provenance');
    expect(footer?.textContent).toContain('Jane Doe');
  });

  it('renders time element with ISO date', () => {
    fixture.detectChanges();
    const time: HTMLTimeElement = fixture.nativeElement.querySelector('time');
    expect(time?.getAttribute('dateTime')).toBe('2026-06-15');
  });

  it('emits imageClicked when the media trigger button is clicked (FR-001)', () => {
    fixture.detectChanges();
    let emitted = 0;
    fixture.componentInstance.imageClicked.subscribe(() => emitted++);
    const trigger: HTMLButtonElement = fixture.nativeElement.querySelector('.orbit-obs__media-trigger');
    trigger.click();
    expect(emitted).toBe(1);
  });
});
