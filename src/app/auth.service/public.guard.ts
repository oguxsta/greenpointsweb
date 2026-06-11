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


export const publicGuard: CanActivateFn = async (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  await whenSignalTrue(authService.authReady);
  if (authService.currentUser()) {
    const userType = authService.currentUserType();
    if      (userType === 'COLETOR')    router.navigate(['/telacoletor']);
    else if (userType === 'RECICLADOR') router.navigate(['/telareciclador']);
    else if (userType === 'ADMIN')      router.navigate(['/admin-painel']);
   
    else if (userType === 'EMPRESA')    router.navigate(['/validar-coleta']);
    else                                router.navigate(['/perfil']);
    return false;
  }
  return true;
};
