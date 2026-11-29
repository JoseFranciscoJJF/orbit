import { TestBed } from '@angular/core/testing';
import { LanguageService } from './language.service';
import { provideTranslocoTesting } from '../../../testing/provide-transloco-testing';

describe('LanguageService', () => {
  let service: LanguageService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideTranslocoTesting()],
    });
    service = TestBed.inject(LanguageService);
  });

  it('should create', () => {
    expect(service).toBeTruthy();
  });

  it('defaults to pt', () => {
    expect(service.activeLang()).toBe('pt');
  });

  it('setLang changes activeLang signal', () => {
    service.setLang('en');
    expect(service.activeLang()).toBe('en');
  });

  it('setLang persists to localStorage', () => {
    service.setLang('en');
    expect(localStorage.getItem('orbit-lang')).toBe('en');
  });

  it('init restores lang from localStorage', () => {
    localStorage.setItem('orbit-lang', 'en');
    service.init();
    expect(service.activeLang()).toBe('en');
  });

  it('init ignores invalid values in localStorage', () => {
    localStorage.setItem('orbit-lang', 'fr');
    service.init();
    expect(service.activeLang()).toBe('pt');
  });

  it('setLang accepts es (3rd supported language)', () => {
    service.setLang('es');
    expect(service.activeLang()).toBe('es');
    expect(localStorage.getItem('orbit-lang')).toBe('es');
  });

  it('setLang back to pt updates signal', () => {
    service.setLang('en');
    service.setLang('pt');
    expect(service.activeLang()).toBe('pt');
    expect(localStorage.getItem('orbit-lang')).toBe('pt');
  });
});
