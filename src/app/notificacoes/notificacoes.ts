import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../auth.service/auth.service';

export interface Notificacao {
  id: string;
  usuarioId: string;
  titulo: string;
  mensagem: string;
  tipo: string; 
  dataCriacao: number;
}

@Component({
  selector: 'app-notificacoes',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './notificacoes.html',
  styleUrls: ['./notificacoes.css'],
})
export class Notificacoes implements OnInit {
  private authService = inject(AuthService);
  private router = inject(Router);

  notificacoes = signal<Notificacao[]>([]);
  isLoading = signal(true);
  errorMessage = signal<string | null>(null);

  ngOnInit() {
    const user = this.authService.currentUser();
    if (user) {
      this.carregar(user.id);
    } else {
      this.router.navigate(['/login']);
    }
  }

  async carregar(userId: string) {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    try {
      const data = await this.authService.get<Notificacao[]>(
        `/api/usuario/${userId}/notificacoes`
      );
      
      this.notificacoes.set(
        data.sort((a, b) => (b.dataCriacao ?? 0) - (a.dataCriacao ?? 0))
      );
    } catch {
      this.errorMessage.set('Não foi possível carregar as notificações.');
    } finally {
      this.isLoading.set(false);
    }
  }

  getIcone(tipo: string): string {
    switch (tipo?.toUpperCase()) {
      case 'SUCESSO': return '✅';
      case 'ALERTA':  return '⚠️';
      default:        return 'ℹ️';
    }
  }

  getTipoClass(tipo: string): string {
    switch (tipo?.toUpperCase()) {
      case 'SUCESSO': return 'tipo-sucesso';
      case 'ALERTA':  return 'tipo-alerta';
      default:        return 'tipo-info';
    }
  }

  formatData(ts: number): string {
    if (!ts) return '';
    const agora = Date.now();
    const diff = agora - ts;
    const min  = Math.floor(diff / 60000);
    const hora = Math.floor(diff / 3600000);
    const dia  = Math.floor(diff / 86400000);
    if (min < 1)   return 'agora mesmo';
    if (min < 60)  return `há ${min} min`;
    if (hora < 24) return `há ${hora}h`;
    if (dia < 7)   return `há ${dia} dia${dia > 1 ? 's' : ''}`;
    return new Date(ts).toLocaleDateString('pt-BR', {
      day: '2-digit', month: 'short', year: 'numeric',
    });
  }

  voltar() {
    const tipo = this.authService.currentUserType();
    if (tipo === 'RECICLADOR') this.router.navigate(['/telareciclador']);
    else if (tipo === 'COLETOR') this.router.navigate(['/telacoletor']);
    else this.router.navigate(['/']);
  }
}
