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

  it('trigger shows the active language code, PT by default', () => {
    const trigger: HTMLButtonElement = fixture.nativeElement.querySelector('.orbit-lang-switcher__trigger');
    expect(trigger.textContent).toContain('PT');
  });

  it('options list is closed by default', () => {
    const list = fixture.nativeElement.querySelector('.orbit-lang-switcher__list');
    expect(list.classList.contains('is-open')).toBe(false);
  });

  it('clicking the trigger opens the list with all 3 supported languages', () => {
    fixture.nativeElement.querySelector('.orbit-lang-switcher__trigger').click();
    fixture.detectChanges();
    const list = fixture.nativeElement.querySelector('.orbit-lang-switcher__list');
    const options = fixture.nativeElement.querySelectorAll('.orbit-lang-switcher__option');
    expect(list.classList.contains('is-open')).toBe(true);
    expect(options.length).toBe(3);
  });

  it('selecting an option sets the active language, updates the trigger, and closes the list', () => {
    fixture.nativeElement.querySelector('.orbit-lang-switcher__trigger').click();
    fixture.detectChanges();
    const options = Array.from(fixture.nativeElement.querySelectorAll('.orbit-lang-switcher__option')) as HTMLButtonElement[];
    options[2].click(); // es, third in environment.supportedLocales order
    fixture.detectChanges();

    expect(langService.activeLang()).toBe('es');
    expect(fixture.nativeElement.querySelector('.orbit-lang-switcher__trigger').textContent).toContain('ES');
    expect(fixture.nativeElement.querySelector('.orbit-lang-switcher__list').classList.contains('is-open')).toBe(false);
  });

  it('the active language option is marked aria-selected', () => {
    langService.setLang('en');
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.orbit-lang-switcher__trigger').click();
    fixture.detectChanges();
    const options = Array.from(fixture.nativeElement.querySelectorAll('.orbit-lang-switcher__option')) as HTMLButtonElement[];
    expect(options[1].getAttribute('aria-selected')).toBe('true');
    expect(options[0].getAttribute('aria-selected')).toBe('false');
  });
});
