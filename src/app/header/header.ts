import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../auth.service/auth.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './header.html',
  styleUrls: ['./header.css'],
})
export class Header {
  public authService = inject(AuthService);

  async logout() {
    await this.authService.logout();
  }

  getDashboardLink(type: 'COLETOR' | 'RECICLADOR' | 'ADMIN' | 'EMPRESA' | null): string {
    switch (type) {
      case 'COLETOR':    return '/telacoletor';
      case 'RECICLADOR': return '/telareciclador';
      case 'ADMIN':      return '/admin-painel';
      case 'EMPRESA':    return '/validar-coleta';
      default:           return '/perfil';
    }
  }

  isEmpresa(): boolean {
    return this.authService.currentUserType() === 'EMPRESA';
  }
}
