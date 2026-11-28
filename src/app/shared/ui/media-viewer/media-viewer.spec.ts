import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MediaViewer } from './media-viewer';
import { provideTranslocoTesting } from '../../../../testing/provide-transloco-testing';

// Drives the real (load) template binding end-to-end (not a reach into internals) —
// override naturalWidth/naturalHeight on the actual <img>, then dispatch a real 'load'.
function simulateImageLoad(fixture: ComponentFixture<MediaViewer>, naturalWidth: number, naturalHeight: number): void {
  const img: HTMLImageElement = fixture.nativeElement.querySelector('.orbit-media-viewer__img');
  Object.defineProperty(img, 'naturalWidth', { value: naturalWidth, configurable: true });
  Object.defineProperty(img, 'naturalHeight', { value: naturalHeight, configurable: true });
  img.dispatchEvent(new Event('load'));
}

describe('MediaViewer', () => {
  let fixture: ComponentFixture<MediaViewer>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MediaViewer],
      providers: [provideTranslocoTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(MediaViewer);
    fixture.componentRef.setInput('type', 'image');
    fixture.componentRef.setInput('url', 'https://example.com/real-photo.jpg');
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('renders the real image when it meets the quality threshold (FR-004)', () => {
    fixture.detectChanges();
    simulateImageLoad(fixture, 1920, 1080);
    fixture.detectChanges();
    const img: HTMLImageElement = fixture.nativeElement.querySelector('.orbit-media-viewer__img');
    expect(img).toBeTruthy();
    expect(img.src).toBe('https://example.com/real-photo.jpg');
    expect(fixture.nativeElement.querySelector('orbit-fallback-image')).toBeNull();
  });

  it('swaps to the Fallback Imagery Set when the image is below the 600x600 threshold (FR-004, FR-012)', () => {
    fixture.detectChanges();
    simulateImageLoad(fixture, 121, 102);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.orbit-media-viewer__img')).toBeNull();
    expect(fixture.nativeElement.querySelector('orbit-fallback-image')).toBeTruthy();
  });

  it('flags as degraded when only one dimension is below threshold', () => {
    fixture.detectChanges();
    simulateImageLoad(fixture, 1920, 300);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('orbit-fallback-image')).toBeTruthy();
  });
});
