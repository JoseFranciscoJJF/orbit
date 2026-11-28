import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideLocationMocks } from '@angular/common/testing';
import { SearchPage } from './search-page';
import { provideTranslocoTesting } from '../../../../../testing/provide-transloco-testing';

describe('SearchPage', () => {
  let fixture: ComponentFixture<SearchPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SearchPage],
      providers: [
        provideTranslocoTesting(),
        provideRouter([]),
        provideLocationMocks(),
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
