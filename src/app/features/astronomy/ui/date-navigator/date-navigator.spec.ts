import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DateNavigator } from './date-navigator';
import { CalendarDate } from '../../../../shared/domain/calendar-date';
import { provideTranslocoTesting } from '../../../../../testing/provide-transloco-testing';

const d = (s: string) => CalendarDate.fromString(s);

describe('DateNavigator', () => {
  let fixture: ComponentFixture<DateNavigator>;
  let component: DateNavigator;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DateNavigator],
      providers: [provideTranslocoTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(DateNavigator);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('date', d('2026-06-15'));
    fixture.componentRef.setInput('minDate', d('2026-06-01'));
    fixture.componentRef.setInput('maxDate', d('2026-06-30'));
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('displays current date', () => {
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('time')?.textContent?.trim()).toBe('2026-06-15');
  });

  it('enables both buttons when date is in range', () => {
    fixture.detectChanges();
    const buttons = Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[];
    expect(buttons[0].disabled).toBe(false);
    expect(buttons[1].disabled).toBe(false);
  });

  it('disables prev button at minDate', () => {
    fixture.componentRef.setInput('date', d('2026-06-01'));
    fixture.detectChanges();
    const buttons = Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[];
    expect(buttons[0].disabled).toBe(true);
  });

  it('disables next button at maxDate', () => {
    fixture.componentRef.setInput('date', d('2026-06-30'));
    fixture.detectChanges();
    const buttons = Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[];
    expect(buttons[1].disabled).toBe(true);
  });

  it('emits previous day on prev click', () => {
    fixture.detectChanges();
    let emitted: CalendarDate | undefined;
    component.navigate.subscribe((date) => (emitted = date));
    const buttons = Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[];
    buttons[0].click();
    expect(emitted?.value).toBe('2026-06-14');
  });

  it('emits next day on next click', () => {
    fixture.detectChanges();
    let emitted: CalendarDate | undefined;
    component.navigate.subscribe((date) => (emitted = date));
    const buttons = Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[];
    buttons[1].click();
    expect(emitted?.value).toBe('2026-06-16');
  });
});
