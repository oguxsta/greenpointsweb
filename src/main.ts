import { Component, inject, LOCALE_ID, effect } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter, RouterOutlet, Router } from '@angular/router';
import { routes } from './app/app.route';
import { Header } from './app/header/header';
import { Footer } from './app/footer/footer';
import { AuthService } from './app/auth.service/auth.service';
import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { provideHttpClient } from '@angular/common/http';

registerLocaleData(localePt);

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, Header, Footer],
  template: `
    <app-header></app-header>
    <router-outlet></router-outlet>
    <app-footer></app-footer>
  `,
})
export class App {
  title = 'GreenPoints';
  private authService = inject(AuthService);
  private router = inject(Router);

  constructor() {
    effect(() => {
      const ready = this.authService.authReady();
      const userType = this.authService.currentUserType();
      if (ready && userType === 'ADMIN') {
        if (!this.router.url.startsWith('/admin-painel')) {
          this.router.navigate(['/admin-painel']);
        }
      }
    });
  }
}

bootstrapApplication(App, {
  providers: [
    provideRouter(routes),
    provideHttpClient(), // 🌟 ADICIONADO AQUI! Agora o HttpClient está ativo globalmente.
    { provide: LOCALE_ID, useValue: 'pt-BR' },
    AuthService,
  ],
});