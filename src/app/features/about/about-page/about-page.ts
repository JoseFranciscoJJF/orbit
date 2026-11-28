import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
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

  constructor() {
    effect(() => {
      const title = this.transloco.translate('about.page.title');
      const description = this.transloco.translate('about.page.description');
      this.titleService.setTitle(title);
      this.metaService.updateTag({ name: 'description', content: description });
      this.metaService.updateTag({ property: 'og:title', content: title });
      this.metaService.updateTag({ property: 'og:description', content: description });
      this.metaService.updateTag({ property: 'og:type', content: 'website' });
    });
  }
}
