import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LanguageSwitcher } from './language-switcher';
import { LanguageService } from '../../../core/i18n/language.service';
import { provideTranslocoTesting } from '../../../../testing/provide-transloco-testing';

describe('LanguageSwitcher', () => {
  let fixture: ComponentFixture<LanguageSwitcher>;
  let langService: LanguageService;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [LanguageSwitcher],
      providers: [provideTranslocoTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(LanguageSwitcher);
    langService = TestBed.inject(LanguageService);
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('renders two buttons', () => {
    const btns = fixture.nativeElement.querySelectorAll('.orbit-lang-switcher__btn');
    expect(btns.length).toBe(2);
  });

  it('PT button is active by default', () => {
    const btns = fixture.nativeElement.querySelectorAll('.orbit-lang-switcher__btn');
    expect(btns[0].classList.contains('is-active')).toBe(true);
    expect(btns[1].classList.contains('is-active')).toBe(false);
  });

  it('clicking EN activates EN button', () => {
    const btns = Array.from(fixture.nativeElement.querySelectorAll('.orbit-lang-switcher__btn')) as HTMLButtonElement[];
    btns[1].click();
    fixture.detectChanges();
    expect(btns[1].classList.contains('is-active')).toBe(true);
    expect(btns[0].classList.contains('is-active')).toBe(false);
  });

  it('clicking EN sets activeLang to en', () => {
    const btns = Array.from(fixture.nativeElement.querySelectorAll('.orbit-lang-switcher__btn')) as HTMLButtonElement[];
    btns[1].click();
    expect(langService.activeLang()).toBe('en');
  });

  it('clicking PT after EN restores PT active state', () => {
    langService.setLang('en');
    fixture.detectChanges();
    const btns = Array.from(fixture.nativeElement.querySelectorAll('.orbit-lang-switcher__btn')) as HTMLButtonElement[];
    btns[0].click();
    fixture.detectChanges();
    expect(btns[0].classList.contains('is-active')).toBe(true);
    expect(langService.activeLang()).toBe('pt');
  });

  it('aria-pressed reflects active lang', () => {
    const btns = fixture.nativeElement.querySelectorAll('.orbit-lang-switcher__btn');
    expect(btns[0].getAttribute('aria-pressed')).toBe('true');
    expect(btns[1].getAttribute('aria-pressed')).toBe('false');
  });
});
