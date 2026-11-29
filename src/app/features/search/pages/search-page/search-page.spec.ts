import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideLocationMocks } from '@angular/common/testing';
import { SearchPage } from './search-page';
import { provideTranslocoTesting } from '../../../../../testing/provide-transloco-testing';
import { ASTRONOMY_REPOSITORY } from '../../../astronomy/domain/astronomy.repository';
import { AstronomicalObservation } from '../../../astronomy/domain/astronomical-observation';
import { CalendarDate } from '../../../../shared/domain/calendar-date';
import { Instant } from '../../../../shared/domain/instant';

const mockObs = AstronomicalObservation.create({
  date: CalendarDate.fromString('2026-08-12'),
  title: 'Historical Observation',
  explanation: 'A historical observation.',
  media: { type: 'image', url: 'https://example.com/img.jpg' },
  source: { provider: 'NASA', retrievedAt: Instant.now() },
});

const mockRepo = {
  getToday: () => Promise.resolve(mockObs),
  getByDate: (date: CalendarDate) =>
    date.toString() === '2026-08-12' ? Promise.resolve(mockObs) : Promise.resolve(null),
};

describe('SearchPage', () => {
  let fixture: ComponentFixture<SearchPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SearchPage],
      providers: [
        provideTranslocoTesting(),
        provideRouter([]),
        provideLocationMocks(),
        { provide: ASTRONOMY_REPOSITORY, useValue: mockRepo },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(SearchPage);
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('renders date input', () => {
    expect(fixture.nativeElement.querySelector('input[type="date"]')).toBeTruthy();
  });

  it('renders submit button', () => {
    expect(fixture.nativeElement.querySelector('.orbit-search__submit')).toBeTruthy();
  });

  it('shows hint when no date param', () => {
    expect(fixture.nativeElement.querySelector('.orbit-search__hint')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.orbit-search__results')).toBeNull();
  });

  it('minDate is 1995-06-16', () => {
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input[type="date"]');
    expect(input.min).toBe('1995-06-16');
  });
});
