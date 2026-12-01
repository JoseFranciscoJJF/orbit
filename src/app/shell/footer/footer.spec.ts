import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Footer } from './footer';
import { provideTranslocoTesting } from '../../../testing/provide-transloco-testing';

describe('Footer', () => {
  let component: Footer;
  let fixture: ComponentFixture<Footer>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Footer],
      providers: [provideTranslocoTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(Footer);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('privacy drawer is closed by default', () => {
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.orbit-info-drawer').open).toBe(false);
  });

  it('clicking the privacy link opens the drawer', () => {
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.orbit-footer__privacy-link').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.orbit-info-drawer').open).toBe(true);
  });
});
