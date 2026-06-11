import { Component, OnInit, OnDestroy, inject, signal, WritableSignal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../auth.service/auth.service';

interface DashboardStats {
  
  pedidosFeitos: number;
  pedidosAprovados: number;
  coletasRealizadas: number;
}

@Component({
  selector: 'app-telacoletor',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './telacoletor.html',
  styleUrls: ['./telacoletor.css'],
})
export class Telacoletor implements OnInit, OnDestroy {
  private authService = inject(AuthService);
  private router = inject(Router);

  coletasDisponiveis: WritableSignal<number> = signal(0);
  coletasFinalizadas: WritableSignal<number> = signal(0);
  isLoadingStats = signal(true);
  errorMessage = signal<string | null>(null);

  menuItems = [
    { id: 'pedidos', label: 'Pedidos', icon: '📝', link: '/pedidos-coletor' },
    { id: 'historico', label: 'Histórico', icon: '📜', link: '/historico-coletor' },
    { id: 'resgate', label: 'Resgate', icon: '💰', link: '/resgate' },
    { id: 'usuario', label: 'Usuário', icon: '👤', link: '/perfil' },
    { id: 'descarte', label: 'Descarte', icon: '🗑️', link: '/descarte' },
    { id: 'veiculo', label: 'Meu veículo', icon: '🚚', link: '/meu-veiculo' },
  ];

  constructor() {
    effect(() => {
      const user = this.authService.currentUser();
      const userType = this.authService.currentUserType();
      const ready = this.authService.authReady();
      if (ready) {
        if (user && (userType === 'COLETOR' || userType === 'ADMIN')) {
          this.carregarStats(user.id);
        } else {
          this.isLoadingStats.set(false);
          this.router.navigate(['/login']);
        }
      }
    });
  }

  ngOnInit() {
    
    this.authService.refreshSaldo();
  }

  async carregarStats(userId: string) {
    this.isLoadingStats.set(true);
    this.errorMessage.set(null);
    try {
      
      const stats = await this.authService.get<DashboardStats>(`/api/usuario/${userId}/estatisticas`);
      this.coletasFinalizadas.set(stats.coletasRealizadas ?? 0);

      
      try {
        const disponiveis = await this.authService.get<any[]>('/api/coletor/pedidos/disponiveis');
        this.coletasDisponiveis.set(disponiveis.filter(p => p.recicladorId !== userId).length);
      } catch {
        this.coletasDisponiveis.set(0);
      }
    } catch {
      this.errorMessage.set('Erro ao carregar estatísticas.');
    } finally {
      this.isLoadingStats.set(false);
    }
  }

  ngOnDestroy() {}
}
