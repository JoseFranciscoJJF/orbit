import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Title, Meta } from '@angular/platform-browser';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { Container } from '../../../shared/ui/container/container';

@Component({
  selector: 'orbit-about-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslocoPipe, Container],
  templateUrl: './about-page.html',
  styleUrl: './about-page.scss',
})
export class AboutPage {
  protected readonly linkedInUrl =
    'https://www.linkedin.com/in/jos%C3%A9-francisco-904232340/';
  protected readonly gitHubUrl = 'https://github.com/JoseFranciscoJJF';

  private readonly titleService = inject(Title);
  private readonly metaService = inject(Meta);
  private readonly transloco = inject(TranslocoService);

  // selectTranslate() (not translate()) waits for the translation file to finish loading —
  // translate() returns the raw key as a synchronous fallback, and since it isn't a tracked
  // signal read, an effect() calling it imperatively never reruns once loading completes.
  private readonly title = toSignal(this.transloco.selectTranslate<string>('about.page.title'), {
    initialValue: '',
  });
  private readonly description = toSignal(
    this.transloco.selectTranslate<string>('about.page.description'),
    { initialValue: '' },
  );

  constructor() {
    effect(() => {
      const title = this.title();
      const description = this.description();
      if (!title || !description) return;

      this.titleService.setTitle(title);
      this.metaService.updateTag({ name: 'description', content: description });
      this.metaService.updateTag({ property: 'og:title', content: title });
      this.metaService.updateTag({ property: 'og:description', content: description });
      this.metaService.updateTag({ property: 'og:type', content: 'website' });
    });
  }
}
