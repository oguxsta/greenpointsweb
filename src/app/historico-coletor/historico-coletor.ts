import { Component, OnInit, OnDestroy, inject, signal, WritableSignal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../auth.service/auth.service';

interface ColetaConcluida {
  id: string;
  dataCriacao?: number;
  completedAt?: number;
  createdAt?: number;
  pontosColetorGanhos?: number;
  pontosGanhos?: number;
  fullAddress?: string;
  cep?: string;
  endereco?: string;
  status: string;
}

@Component({
  selector: 'app-historico-coletor',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './historico-coletor.html',
  styleUrls: ['./historico-coletor.css'],
})
export class HistoricoColetor implements OnInit, OnDestroy {
  private authService = inject(AuthService);
  private router = inject(Router);

  historicoConcluido: WritableSignal<ColetaConcluida[]> = signal([]);
  isLoading = signal(true);
  errorMessage = signal<string | null>(null);

  constructor() {
    effect(() => {
      const user = this.authService.currentUser();
      const userType = this.authService.currentUserType();
      const ready = this.authService.authReady();
      if (ready) {
        if (user && (userType === 'COLETOR' || userType === 'ADMIN')) {
          this.carregarHistorico(user.id);
        } else {
          this.isLoading.set(false);
          this.router.navigate(['/login']);
        }
      }
    });
  }

  ngOnInit() {}

  async carregarHistorico(userId: string) {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    try {
      const data = await this.authService.get<any[]>(`/api/coletor/${userId}/historico`);
      const normalizado: ColetaConcluida[] = data.map(p => ({
        ...p,
        createdAt: p.dataCriacao,
        completedAt: p.dataCriacao,
        fullAddress: p.endereco,
        pontosColetorGanhos: p.pontosGanhos ?? 0,
      }));
      this.historicoConcluido.set(normalizado.sort((a, b) => (b.dataCriacao ?? 0) - (a.dataCriacao ?? 0)));
    } catch {
      this.errorMessage.set('Erro ao carregar o histórico.');
    } finally {
      this.isLoading.set(false);
    }
  }

  formatTimestamp(ts: number | undefined): string {
    if (!ts) return 'Data indisponível';
    return new Date(ts).toLocaleDateString('pt-BR', {
      day: '2-digit', month: '2-digit', year: 'numeric',
    });
  }


  formatStatus(status: string): string {
    const map: Record<string, string> = {
      DISPONIVEL:           'Disponível',
      EM_ANDAMENTO:         'Em Andamento',
      AGUARDANDO_VALIDACAO: 'Entregue — Aguardando Validação',
      APROVADO:             'Aprovado ✅',
      CONCLUIDO:            'Concluído ✅',
      REJEITADO:            'Rejeitado pelo Admin',   
    };
    return map[status] ?? status;
  }

  getStatusClass(status: string): string {
    const map: Record<string, string> = {
      APROVADO:             'status-aprovado',
      CONCLUIDO:            'status-aprovado',
      AGUARDANDO_VALIDACAO: 'status-pendente',
      EM_ANDAMENTO:         'status-andamento',
      REJEITADO:            'status-rejeitado',
    };
    return map[status] ?? '';
  }

  ngOnDestroy() {}
}
