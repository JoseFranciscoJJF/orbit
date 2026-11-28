import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NeoCard } from './neo-card';
import { NearEarthObject } from '../../domain/near-earth-object';
import { CalendarDate } from '../../../../shared/domain/calendar-date';
import { provideTranslocoTesting } from '../../../../../testing/provide-transloco-testing';

function makeNeo(overrides: Partial<Parameters<typeof NearEarthObject.create>[0]> = {}) {
  return NearEarthObject.create({
    id: '3542519',
    name: '(2010 PK9)',
    estimatedDiameter: { minKm: 0.05, maxKm: 0.12 },
    absoluteMagnitude: 24.1,
    hazardAssessment: { isPotentiallyHazardous: false, isSentryObject: false },
    closeApproaches: [
      {
        date: CalendarDate.fromString('2026-09-05'),
        relativeVelocity: { kmPerSecond: 12.5 },
        missDistance: { km: 45_000_000, lunar: 117.1 },
        orbitingBody: 'Earth',
      },
    ],
    ...overrides,
  });
}

describe('NeoCard', () => {
  let fixture: ComponentFixture<NeoCard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NeoCard],
      providers: [provideTranslocoTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(NeoCard);
    fixture.componentRef.setInput('neo', makeNeo());
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('renders NEO name', () => {
    fixture.detectChanges();
    const name = fixture.nativeElement.querySelector('.orbit-neo-card__name');
    expect(name?.textContent?.trim()).toBe('(2010 PK9)');
  });

  it('renders close approach date', () => {
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('2026');
  });

  it('shows no hazard badge when not hazardous', () => {
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.orbit-hazard-badge--hazardous')).toBeNull();
  });

  it('shows hazard badge when potentially hazardous', () => {
    fixture.componentRef.setInput('neo', makeNeo({
      hazardAssessment: { isPotentiallyHazardous: true, isSentryObject: false },
    }));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.orbit-hazard-badge--hazardous')).toBeTruthy();
  });

  it('renders miss distance in km and LD', () => {
    fixture.detectChanges();
    const text: string = fixture.nativeElement.textContent;
    expect(text).toContain('km');
    expect(text).toContain('LD');
  });
});
