import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HazardBadge } from './hazard-badge';
import { provideTranslocoTesting } from '../../../../../testing/provide-transloco-testing';

describe('HazardBadge', () => {
  let fixture: ComponentFixture<HazardBadge>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HazardBadge],
      providers: [provideTranslocoTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(HazardBadge);
  });

  it('should create', () => {
    fixture.componentRef.setInput('hazard', { isPotentiallyHazardous: false, isSentryObject: false });
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('renders no badges when not hazardous and not sentry', () => {
    fixture.componentRef.setInput('hazard', { isPotentiallyHazardous: false, isSentryObject: false });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.orbit-hazard-badge').length).toBe(0);
  });

  it('renders hazardous badge when isPotentiallyHazardous is true', () => {
    fixture.componentRef.setInput('hazard', { isPotentiallyHazardous: true, isSentryObject: false });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.orbit-hazard-badge--hazardous')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.orbit-hazard-badge--sentry')).toBeNull();
  });

  it('renders sentry badge when isSentryObject is true', () => {
    fixture.componentRef.setInput('hazard', { isPotentiallyHazardous: false, isSentryObject: true });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.orbit-hazard-badge--sentry')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.orbit-hazard-badge--hazardous')).toBeNull();
  });

  it('renders both badges when hazardous and sentry', () => {
    fixture.componentRef.setInput('hazard', { isPotentiallyHazardous: true, isSentryObject: true });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.orbit-hazard-badge').length).toBe(2);
  });
});
