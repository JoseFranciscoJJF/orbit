import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DetailDrawer } from './detail-drawer';
import { MediaDetail } from '../../domain/media-detail';
import { provideTranslocoTesting } from '../../../../testing/provide-transloco-testing';

const PUBLIC_DOMAIN: MediaDetail = {
  imageUrl: 'https://example.com/photo.jpg',
  title: 'A real photo',
  explanation: 'Some explanation',
  credit: { kind: 'public-domain' },
  creditLabel: undefined,
};

const CREDITED: MediaDetail = {
  imageUrl: 'https://example.com/photo.jpg',
  title: 'A credited photo',
  explanation: undefined,
  credit: { kind: 'credited', sourceUrl: 'https://example.com/article' },
  creditLabel: 'Jane Smith',
};

describe('DetailDrawer', () => {
  let fixture: ComponentFixture<DetailDrawer>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DetailDrawer],
      providers: [provideTranslocoTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(DetailDrawer);
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('renders no open dialog when content() is null', () => {
    fixture.detectChanges();
    const dialog: HTMLDialogElement = fixture.nativeElement.querySelector('.orbit-detail-drawer');
    expect(dialog.open).toBe(false);
  });

  it('opens the dialog when content() is set', () => {
    fixture.componentRef.setInput('content', PUBLIC_DOMAIN);
    fixture.detectChanges();
    const dialog: HTMLDialogElement = fixture.nativeElement.querySelector('.orbit-detail-drawer');
    expect(dialog.open).toBe(true);
    expect(dialog.querySelector('.orbit-detail-drawer__title')?.textContent).toContain('A real photo');
  });

  it('shows a direct Download action for a public-domain image, never View source', () => {
    fixture.componentRef.setInput('content', PUBLIC_DOMAIN);
    fixture.detectChanges();
    const actions = fixture.nativeElement.querySelectorAll('.orbit-detail-drawer__action');
    expect(actions.length).toBe(1);
    expect((actions[0] as HTMLAnchorElement).hasAttribute('download')).toBe(true);
  });

  it('shows only a View source/credit action for a credited image, never Download', () => {
    fixture.componentRef.setInput('content', CREDITED);
    fixture.detectChanges();
    const actions = fixture.nativeElement.querySelectorAll('.orbit-detail-drawer__action');
    expect(actions.length).toBe(1);
    const action = actions[0] as HTMLAnchorElement;
    expect(action.hasAttribute('download')).toBe(false);
    expect(action.getAttribute('href')).toBe('https://example.com/article');
  });

  it('renders the creditLabel as plain text, independent of which action is shown (FR-002)', () => {
    fixture.componentRef.setInput('content', CREDITED);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.orbit-detail-drawer__credit')?.textContent).toContain('Jane Smith');
  });

  it('emits closed when the native dialog fires its close event (Escape/native dismiss in a real browser)', () => {
    fixture.componentRef.setInput('content', PUBLIC_DOMAIN);
    fixture.detectChanges();
    let closedCount = 0;
    fixture.componentInstance.closed.subscribe(() => closedCount++);
    const dialog: HTMLDialogElement = fixture.nativeElement.querySelector('.orbit-detail-drawer');
    // jsdom has no showModal()/native Escape handling (confirmed: not implemented) — this
    // dispatches the same 'close' event a real browser would fire natively, verifying the
    // component's own wiring without depending on jsdom's missing modal behavior.
    dialog.dispatchEvent(new Event('close'));
    expect(closedCount).toBe(1);
  });

  it('emits closed on explicit close-button click', () => {
    fixture.componentRef.setInput('content', PUBLIC_DOMAIN);
    fixture.detectChanges();
    let closedCount = 0;
    fixture.componentInstance.closed.subscribe(() => closedCount++);
    const closeBtn: HTMLButtonElement = fixture.nativeElement.querySelector('.orbit-detail-drawer__close');
    closeBtn.click();
    expect(closedCount).toBe(1);
  });

  it('emits closed on backdrop click (click lands on the dialog element itself, not its content)', () => {
    fixture.componentRef.setInput('content', PUBLIC_DOMAIN);
    fixture.detectChanges();
    let closedCount = 0;
    fixture.componentInstance.closed.subscribe(() => closedCount++);
    const dialog: HTMLDialogElement = fixture.nativeElement.querySelector('.orbit-detail-drawer');
    dialog.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(closedCount).toBe(1);
  });
});
