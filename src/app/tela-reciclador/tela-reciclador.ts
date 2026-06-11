import { Component, OnInit, OnDestroy, inject, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../auth.service/auth.service';

@Component({
  selector: 'app-tela-reciclador',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './tela-reciclador.html',
  styleUrls: ['./tela-reciclador.css'],
})
export class TelaReciclador implements OnInit, OnDestroy {
  private authService = inject(AuthService);
  private router = inject(Router);

  userName = signal('Reciclador');

  menuItems = [
    { id: 'registrar', label: 'Registrar', icon: '♻️', link: '/registrarreciclagem' },
    { id: 'historico', label: 'Histórico', icon: '📜', link: '/historicoreciclador' },
    { id: 'premios', label: 'Prêmios', icon: '💰', link: '/premios' },
    { id: 'usuario', label: 'Usuário', icon: '👤', link: '/perfil' },
  ];

  constructor() {
    effect(() => {
      const user = this.authService.currentUser();
      const userType = this.authService.currentUserType();
      const ready = this.authService.authReady();
      if (ready) {
        if (user && (userType === 'RECICLADOR' || userType === 'ADMIN')) {
          this.userName.set(user.nome || user.email?.split('@')[0] || 'Reciclador');
        } else {
          this.router.navigate(['/login']);
        }
      }
    });
  }

  ngOnInit() {
    
    this.authService.refreshSaldo();
  }
  ngOnDestroy() {}
}
