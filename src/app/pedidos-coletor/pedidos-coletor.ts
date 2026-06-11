import { Component, OnInit, OnDestroy, inject, signal, WritableSignal, effect } from '@angular/core';
import { CommonModule, KeyValuePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../auth.service/auth.service';

interface Pedido {
  id: string;
  dataCriacao?: number;
  coletorId?: string;
  recicladorId?: string;
  status: string;
  materiais?: { [key: string]: number };
  endereco?: string;
  descricao?: string;
  pontosGanhos?: number;
  fotoUrl?: string;
  lat?: number;
  lon?: number;
}

interface EmpresaDescarte {
  id: string;
  nome: string;
  cep?: string;
  cidade?: string;
  enderecoCompleto?: string;
  materiais?: { [key: string]: number };
  
  lat?: number;
  lon?: number;
  pontosBonusBlackFriday?: number;
}

@Component({
  selector: 'app-pedidos-coletor',
  standalone: true,
  imports: [CommonModule, RouterLink, KeyValuePipe],
  templateUrl: './pedidos-coletor.html',
  styleUrls: ['./pedidos-coletor.css'],
})
export class PedidosColetor implements OnInit, OnDestroy {
  private authService = inject(AuthService);
  private router = inject(Router);

  coletorId: string | null = null;

  pedidosPendentes: WritableSignal<Pedido[]> = signal([]);
  pedidoSelecionado = signal<Pedido | null>(null);
  empresasDescarte: WritableSignal<EmpresaDescarte[]> = signal([]);
  empresaSelecionadaId = signal<string | null>(null);

  isLoadingPedidos = signal(true);
  isLoadingDetalhes = signal(false);
  isUpdatingStatus = signal(false);
  isLoadingEmpresas = signal(false);
  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);
  hasVehicleData = signal<boolean | null>(null);
  codigoValidacao = signal<string | null>(null);
  imagemAmpliada = signal(false);

  constructor() {
    effect(() => {
      const user = this.authService.currentUser();
      const userType = this.authService.currentUserType();
      const ready = this.authService.authReady();
      if (ready) {
        if (user && (userType === 'COLETOR' || userType === 'ADMIN')) {
          this.coletorId = user.id;
          this.hasVehicleData.set(userType === 'ADMIN' ? true : (user.veiculoValidado ?? false));
          this.carregarPedidos();
          this.carregarEmpresas();
        } else {
          this.isLoadingPedidos.set(false);
          this.router.navigate(['/login']);
        }
      }
    });
  }

  ngOnInit() {}

  async carregarPedidos() {
    this.isLoadingPedidos.set(true);
    this.errorMessage.set(null);
    try {
      const data = await this.authService.get<Pedido[]>('/api/coletor/pedidos/disponiveis');
      
      const filtrados = data.filter(p => p.recicladorId !== this.coletorId);
      this.pedidosPendentes.set(
        filtrados.sort((a, b) => (b.dataCriacao ?? 0) - (a.dataCriacao ?? 0))
      );
    } catch {
      this.errorMessage.set('Erro ao carregar pedidos disponíveis.');
    } finally {
      this.isLoadingPedidos.set(false);
    }
  }

  async carregarEmpresas() {
    this.isLoadingEmpresas.set(true);
    try {
      const data = await this.authService.get<EmpresaDescarte[]>('/api/coletor/locais-descarte');
      this.empresasDescarte.set(data.map(e => ({
        ...e,
        cidade: e.cidade ?? (e.enderecoCompleto ? e.enderecoCompleto.split(',').pop()?.trim() : ''),
      })));
    } catch {
      console.error('Erro ao carregar empresas de descarte.');
    } finally {
      this.isLoadingEmpresas.set(false);
    }
  }

  async selecionarPedido(pedidoId: string) {
    this.isLoadingDetalhes.set(true);
    this.pedidoSelecionado.set(null);
    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.codigoValidacao.set(null);
    this.empresaSelecionadaId.set(null);
    this.imagemAmpliada.set(false);
    try {
      const data = await this.authService.get<Pedido>(`/api/reciclador/pedidos/${pedidoId}`);
      this.pedidoSelecionado.set(data);
    } catch {
      this.errorMessage.set('Pedido não encontrado. Pode já ter sido aceito.');
      this.voltarParaLista();
    } finally {
      this.isLoadingDetalhes.set(false);
    }
  }

  voltarParaLista() {
    this.pedidoSelecionado.set(null);
    this.successMessage.set(null);
    this.codigoValidacao.set(null);
    this.empresaSelecionadaId.set(null);
    this.carregarPedidos();
  }

  async aceitarPedido(pedidoId: string) {
    if (!this.coletorId || !this.hasVehicleData()) {
      this.errorMessage.set('Para aceitar, seu veículo precisa estar validado pelo Admin.');
      return;
    }
    
    const pedidoAtual = this.pedidoSelecionado();
    if (pedidoAtual?.recicladorId && pedidoAtual.recicladorId === this.coletorId) {
      this.errorMessage.set('Você não pode coletar o seu próprio pedido de reciclagem.');
      return;
    }
    if (!this.empresaSelecionadaId()) {
      this.errorMessage.set('Selecione um local de descarte antes de aceitar.');
      return;
    }
    this.isUpdatingStatus.set(true);
    this.errorMessage.set(null);
    try {
      await this.authService.putText(
        `/api/coletor/pedidos/${pedidoId}/aceitar?coletorId=${this.coletorId}`, {}
      );
      this.pedidoSelecionado.update(p =>
        p ? { ...p, status: 'EM_ANDAMENTO', coletorId: this.coletorId! } : null
      );
      this.successMessage.set('✅ Coleta aceita com sucesso! Dirija-se ao local.');
    } catch (e: any) {
      const msg = e.message ?? '';
      if (msg.includes('próprio') || msg.includes('proprio')) {
        this.errorMessage.set('Você não pode coletar o seu próprio pedido de reciclagem.');
      } else if (msg.includes('aceito')) {
        this.errorMessage.set('Este pedido já foi aceito por outro coletor.');
      } else {
        this.errorMessage.set('Erro ao aceitar o pedido.');
      }
    } finally {
      this.isUpdatingStatus.set(false);
    }
  }

  async finalizarPedido(pedidoId: string) {
    const empresaId = this.empresaSelecionadaId();
    if (!empresaId) {
      this.errorMessage.set('Selecione o local de descarte antes de finalizar.');
      return;
    }
    this.isUpdatingStatus.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);
    try {
      
      const empresa = this.empresaSelecionada;
      const pedido = this.pedidoSelecionado();

      let distancia = 0;
      if (pedido?.lat != null && pedido?.lon != null && empresa?.lat != null && empresa?.lon != null) {
        distancia = this.calcularHaversine(pedido.lat, pedido.lon, empresa.lat, empresa.lon);
      }
      const bonus = empresa?.pontosBonusBlackFriday ?? 0;
      const pontosGanhos = Math.max(10, Math.round(distancia * 10)) + bonus;

      const codigo = await this.authService.putText(`/api/coletor/pedidos/${pedidoId}/finalizar`, {
        distancia: parseFloat(distancia.toFixed(2)),
        pontosGanhos: pontosGanhos,
        tempo: '00:00',
        empresaId: empresaId,
      });
      this.codigoValidacao.set(codigo);
      this.pedidoSelecionado.update(p => p ? { ...p, status: 'AGUARDANDO_VALIDACAO' } : null);
      this.successMessage.set('Coleta finalizada! Apresente o código abaixo ao ponto de descarte.');
    } catch {
      this.errorMessage.set('Erro ao finalizar o pedido. Tente novamente.');
    } finally {
      this.isUpdatingStatus.set(false);
    }
  }

  
  private calcularHaversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; 
    const dLat = this.grausParaRad(lat2 - lat1);
    const dLon = this.grausParaRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.grausParaRad(lat1)) * Math.cos(this.grausParaRad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private grausParaRad(graus: number): number {
    return graus * (Math.PI / 180);
  }

  async cancelarPedido(pedidoId: string) {
    this.isUpdatingStatus.set(true);
    this.errorMessage.set(null);
    try {
      await this.authService.putText(`/api/coletor/pedidos/${pedidoId}/cancelar`, {});
      this.voltarParaLista();
    } catch {
      this.errorMessage.set('Erro ao cancelar o pedido.');
    } finally {
      this.isUpdatingStatus.set(false);
    }
  }

  formatTimestamp(ts: number | undefined): string {
    if (!ts) return 'Data N/D';
    return new Date(ts).toLocaleDateString('pt-BR', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  }

  formatMateriais(materiais: { [key: string]: number } | undefined): string[] {
    if (!materiais) return ['N/D'];
    const list = Object.entries(materiais)
      .filter(([_, qty]) => qty > 0)
      .map(([key, qty]) => `${key.charAt(0).toUpperCase() + key.slice(1)} — ${qty} ${qty === 1 ? 'saco' : 'sacos'}`);
    return list.length > 0 ? list : ['Nenhum material'];
  }

  formatStatus(status: string): string {
    const map: Record<string, string> = {
      DISPONIVEL: 'Disponível',
      EM_ANDAMENTO: 'Em Andamento',
      AGUARDANDO_VALIDACAO: 'Aguardando Validação',
      CONCLUIDO: 'Concluído',
    };
    return map[status] ?? status;
  }

  get empresaSelecionada(): EmpresaDescarte | null {
    const id = this.empresaSelecionadaId();
    return this.empresasDescarte().find(e => e.id === id) ?? null;
  }

  toggleImagem() {
    this.imagemAmpliada.set(!this.imagemAmpliada());
  }

  ngOnDestroy() {}
}
