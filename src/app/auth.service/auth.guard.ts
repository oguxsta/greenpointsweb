import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { AuthService } from './auth.service';
import { effect } from '@angular/core';

function whenSignalTrue(s: () => boolean): Promise<void> {
  if (s()) return Promise.resolve();
  return new Promise((resolve) => {
    const stop = effect(() => {
      if (s()) { stop.destroy(); resolve(); }
    });
  });
}


export const authGuard: CanActivateFn = async (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  await whenSignalTrue(authService.authReady);
  if (authService.currentUser()) return true;
  router.navigate(['/login']);
  return false;
};


