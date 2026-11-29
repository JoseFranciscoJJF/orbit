import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslatableText } from './translatable-text';
import { TranslationService, TranslationUnavailableError } from '../../../core/translation/translation.service';
import { LanguageService } from '../../../core/i18n/language.service';
import { provideTranslocoTesting } from '../../../../testing/provide-transloco-testing';

describe('TranslatableText', () => {
  let fixture: ComponentFixture<TranslatableText>;
  let languageService: LanguageService;
  let translateSpy: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    translateSpy = vi.fn();
    await TestBed.configureTestingModule({
      imports: [TranslatableText],
      providers: [
        provideTranslocoTesting(),
        { provide: TranslationService, useValue: { translate: translateSpy } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TranslatableText);
    fixture.componentRef.setInput('text', 'A distant star observed by Hubble.');
    languageService = TestBed.inject(LanguageService);
  });

  it('should create', () => {
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('shows the original English text and no affordance when active language is English', () => {
    languageService.setLang('en');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.orbit-translatable-text__content').textContent).toContain('distant star');
    expect(fixture.nativeElement.querySelector('.orbit-translatable-text__footer')).toBeNull();
  });

  it('shows a Translate button when active language is not English (pt)', () => {
    languageService.setLang('pt');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.orbit-translatable-text__action')).toBeTruthy();
  });

  it('shows the translated text and a disclosure after a successful translation', async () => {
    languageService.setLang('pt');
    fixture.detectChanges();
    translateSpy.mockResolvedValue('Uma estrela distante observada pelo Hubble.');

    fixture.nativeElement.querySelector('.orbit-translatable-text__action').click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(translateSpy).toHaveBeenCalledWith('A distant star observed by Hubble.', 'pt');
    expect(fixture.nativeElement.querySelector('.orbit-translatable-text__content').textContent).toContain('estrela distante');
    expect(fixture.nativeElement.querySelector('.orbit-translatable-text__disclosure')).toBeTruthy();
  });

  it('"view original" reverts to the English text', async () => {
    languageService.setLang('es');
    fixture.detectChanges();
    translateSpy.mockResolvedValue('Una estrella distante.');

    fixture.nativeElement.querySelector('.orbit-translatable-text__action').click();
    await fixture.whenStable();
    fixture.detectChanges();

    fixture.nativeElement.querySelectorAll('.orbit-translatable-text__action')[0].click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.orbit-translatable-text__content').textContent).toContain('distant star');
  });

  it('shows a compact error, never blocking the original text, when translation fails', async () => {
    languageService.setLang('pt');
    fixture.detectChanges();
    translateSpy.mockRejectedValue(new TranslationUnavailableError('down'));

    fixture.nativeElement.querySelector('.orbit-translatable-text__action').click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.orbit-translatable-text__status--error')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.orbit-translatable-text__content').textContent).toContain('distant star');
  });
});
