import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { AuthService } from './auth.service';

export const roleGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const allowedRoles = route.data['roles'] as Array<'COLETOR' | 'RECICLADOR' | 'ADMIN' | 'EMPRESA'>;

  if (!allowedRoles || allowedRoles.length === 0) return false;

  const userType = authService.currentUserType();
  if (userType && allowedRoles.includes(userType)) return true;

  if (userType === 'COLETOR') router.navigate(['/telacoletor']);
  else if (userType === 'RECICLADOR') router.navigate(['/telareciclador']);
  else if (userType === 'EMPRESA') router.navigate(['/validar-coleta']);
  else if (userType === 'ADMIN') router.navigate(['/admin-painel']);
  else router.navigate(['/login']);
  return false;
};
