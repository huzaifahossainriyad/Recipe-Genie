import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { RouterOutlet, RouterLink } from '@angular/router';
import { translations } from './i18n/translations';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {
  language = signal<'en' | 'bn'>('en');
  isUserGuideVisible = signal(false);
  guideTab = signal<'en' | 'bn'>('en');

  t = computed(() => {
    return (key: keyof (typeof translations)['en']) => translations[this.language()][key] || key;
  });

  constructor() {
    effect(() => {
      // Syncs the modal tab with the global language selection
      this.guideTab.set(this.language());
    });
  }

  switchLanguage(lang: 'en' | 'bn'): void {
    this.language.set(lang);
  }

  showUserGuide(): void {
    this.isUserGuideVisible.set(true);
  }

  hideUserGuide(): void {
    this.isUserGuideVisible.set(false);
  }
}
