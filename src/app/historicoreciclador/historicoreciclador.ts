import { Component, OnInit, OnDestroy, inject, signal, WritableSignal, effect } from '@angular/core';
import { CommonModule, KeyValuePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../auth.service/auth.service';

interface HistoricoItem {
  id: string;
  dataCriacao?: number;
  materiais?: { [key: string]: number };
  pontosGanhos?: number;
  endereco?: string;
  descricao?: string;
  status: string;
  recicladorId?: string;
  coletorId?: string;
  fotoUrl?: string;
}

interface DetalhesItem extends HistoricoItem {
  formattedDate: string;
  materialList: string[];
}

@Component({
  selector: 'app-historicoreciclador',
  standalone: true,
  imports: [CommonModule, RouterLink, KeyValuePipe],
  templateUrl: './historicoreciclador.html',
  styleUrls: ['./historicoreciclador.css'],
})
export class HistoricoReciclador implements OnInit, OnDestroy {
  private authService = inject(AuthService);
  private router = inject(Router);

  historico: WritableSignal<HistoricoItem[]> = signal([]);
  isLoading = signal(true);
  errorMessage = signal<string | null>(null);
  isSaving = signal(false);
  itemSelecionadoParaDetalhes: WritableSignal<DetalhesItem | null> = signal(null);
  isDeleteModalVisible = signal(false);
  itemParaExcluirId: WritableSignal<string | null> = signal(null);

  constructor() {
    effect(() => {
      const user = this.authService.currentUser();
      const userType = this.authService.currentUserType();
      const ready = this.authService.authReady();
      if (ready) {
        if (user && (userType === 'RECICLADOR' || userType === 'ADMIN')) {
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
      const data = await this.authService.get<HistoricoItem[]>(`/api/reciclador/${userId}/pedidos`);
      this.historico.set(data.sort((a, b) => (b.dataCriacao ?? 0) - (a.dataCriacao ?? 0)));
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
      hour: '2-digit', minute: '2-digit',
    });
  }

  formatStatus(status: string | undefined): string {
    const map: Record<string, string> = {
      DISPONIVEL: 'Disponível',
      EM_ANDAMENTO: 'Em Andamento',
      AGUARDANDO_VALIDACAO: 'Aguardando Validação',
      CONCLUIDO: 'Concluído',
      REJEITADO: 'Rejeitado',
    };
    return map[status ?? ''] ?? status ?? 'N/A';
  }

  formatMateriais(materiais: { [key: string]: number } | undefined): string[] {
    if (!materiais) return ['N/D'];
    const list = Object.entries(materiais)
      .filter(([_, qty]) => qty > 0)
      .map(([key, qty]) => `${key.charAt(0).toUpperCase() + key.slice(1)} — ${qty} ${qty === 1 ? 'saco' : 'sacos'}`);
    return list.length > 0 ? list : ['Nenhum material especificado'];
  }

  abrirModalExcluir(itemId: string) {
    this.itemParaExcluirId.set(itemId);
    this.isDeleteModalVisible.set(true);
  }

  fecharModalExcluir() {
    this.itemParaExcluirId.set(null);
    this.isDeleteModalVisible.set(false);
  }

  async confirmarExclusao() {
    const itemId = this.itemParaExcluirId();
    if (!itemId) return;
    this.isSaving.set(true);
    try {
      await this.authService.delete(`/api/reciclador/pedidos/${itemId}`);
      this.historico.update(list => list.filter(i => i.id !== itemId));
      this.fecharModalExcluir();
    } catch {
      this.errorMessage.set('Erro ao excluir o pedido.');
      this.fecharModalExcluir();
    } finally {
      this.isSaving.set(false);
    }
  }

  editarPedido(itemId: string) {
    this.router.navigate(['/registrarreciclagem', itemId]);
  }

  verDetalhes(item: HistoricoItem) {
    this.itemSelecionadoParaDetalhes.set({
      ...item,
      formattedDate: this.formatTimestamp(item.dataCriacao),
      materialList: this.formatMateriais(item.materiais),
    });
  }

  fecharModalDetalhes() {
    this.itemSelecionadoParaDetalhes.set(null);
  }

  ngOnDestroy() {}
}
