import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ErrorState } from './error-state';

describe('ErrorState', () => {
  let fixture: ComponentFixture<ErrorState>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ErrorState],
    }).compileComponents();

    fixture = TestBed.createComponent(ErrorState);
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('renders default title', () => {
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.orbit-error-state__title')?.textContent?.trim()).toBe('Algo correu mal');
  });

  it('renders custom title', () => {
    fixture.componentRef.setInput('title', 'Failed');
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.orbit-error-state__title')?.textContent?.trim()).toBe('Failed');
  });

  it('hides message when not provided', () => {
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.orbit-error-state__message')).toBeNull();
  });

  it('renders message when provided', () => {
    fixture.componentRef.setInput('message', 'Network error');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.orbit-error-state__message')?.textContent?.trim()).toBe('Network error');
  });

  it('shows retry button by default', () => {
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.orbit-error-state__retry')).toBeTruthy();
  });

  it('hides retry button when retryable is false', () => {
    fixture.componentRef.setInput('retryable', false);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.orbit-error-state__retry')).toBeNull();
  });

  it('emits retry on button click', () => {
    fixture.detectChanges();
    let emitted = false;
    fixture.componentInstance.retry.subscribe(() => (emitted = true));
    fixture.nativeElement.querySelector('.orbit-error-state__retry')?.click();
    expect(emitted).toBe(true);
  });

  it('has role alert for accessibility', () => {
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeTruthy();
  });
});
