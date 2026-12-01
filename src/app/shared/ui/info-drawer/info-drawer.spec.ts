import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component } from '@angular/core';
import { InfoDrawer } from './info-drawer';
import { provideTranslocoTesting } from '../../../../testing/provide-transloco-testing';

@Component({
  standalone: true,
  imports: [InfoDrawer],
  template: `
    <orbit-info-drawer [open]="open" [title]="'Test Title'" (closed)="closedCount = closedCount + 1">
      <p>Projected body content</p>
    </orbit-info-drawer>
  `,
})
class HostComponent {
  open = false;
  closedCount = 0;
}

describe('InfoDrawer', () => {
  let fixture: ComponentFixture<HostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: [provideTranslocoTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(HostComponent);
  });

  it('renders no open dialog when open is false', () => {
    fixture.detectChanges();
    const dialog: HTMLDialogElement = fixture.nativeElement.querySelector('.orbit-info-drawer');
    expect(dialog.open).toBe(false);
  });

  it('opens and projects title and body content when open is true', () => {
    fixture.componentInstance.open = true;
    fixture.detectChanges();
    const dialog: HTMLDialogElement = fixture.nativeElement.querySelector('.orbit-info-drawer');
    expect(dialog.open).toBe(true);
    expect(dialog.querySelector('.orbit-info-drawer__title')?.textContent).toContain('Test Title');
    expect(dialog.textContent).toContain('Projected body content');
  });

  it('emits closed on close-button click', () => {
    fixture.componentInstance.open = true;
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.orbit-info-drawer__close').click();
    expect(fixture.componentInstance.closedCount).toBe(1);
  });

  it('emits closed on backdrop click', () => {
    fixture.componentInstance.open = true;
    fixture.detectChanges();
    const dialog: HTMLDialogElement = fixture.nativeElement.querySelector('.orbit-info-drawer');
    dialog.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(fixture.componentInstance.closedCount).toBe(1);
  });
});
