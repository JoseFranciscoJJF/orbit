import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FallbackImage } from './fallback-image';
import { provideTranslocoTesting } from '../../../../testing/provide-transloco-testing';

describe('FallbackImage', () => {
  let fixture: ComponentFixture<FallbackImage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FallbackImage],
      providers: [provideTranslocoTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(FallbackImage);
  });

  it('should create', () => {
    fixture.componentRef.setInput('reason', 'low-quality');
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('renders an image from the fallback set', () => {
    fixture.componentRef.setInput('reason', 'low-quality');
    fixture.detectChanges();
    const img: HTMLImageElement | null = fixture.nativeElement.querySelector('.orbit-fallback-image__img');
    expect(img).toBeTruthy();
    expect(img!.src).toContain('/images/fallback/');
  });

  it('never presents the fallback as the real observation (always renders a disclosure caption element)', () => {
    fixture.componentRef.setInput('reason', 'low-quality');
    fixture.detectChanges();
    // Translation text itself isn't exercised here — provideTranslocoTesting() uses an
    // intentionally empty loader (project convention, see hazard-badge.spec.ts); what
    // matters structurally is that a caption element is always present, never silently
    // omitted, so the substitution can never pass as the real observation.
    const caption = fixture.nativeElement.querySelector('.orbit-fallback-image__caption');
    expect(caption).toBeTruthy();
  });

  it('picks the same image deterministically regardless of render count (no SSR/hydration mismatch risk)', () => {
    fixture.componentRef.setInput('reason', 'low-quality');
    fixture.detectChanges();
    const firstSrc = fixture.nativeElement.querySelector('.orbit-fallback-image__img').src;

    const second = TestBed.createComponent(FallbackImage);
    second.componentRef.setInput('reason', 'low-quality');
    second.detectChanges();
    const secondSrc = second.nativeElement.querySelector('.orbit-fallback-image__img').src;

    expect(firstSrc).toBe(secondSrc);
  });

  it('accepts both reason values without error', () => {
    fixture.componentRef.setInput('reason', 'provider-error');
    expect(() => fixture.detectChanges()).not.toThrow();
    expect(fixture.nativeElement.querySelector('.orbit-fallback-image__caption')).toBeTruthy();
  });
});
