import { Component, OnInit, OnDestroy, inject, signal, WritableSignal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../auth.service/auth.service';


interface Pedido {
  id: string;
  createdAt: number;
  fullAddress: string;
  cep: string;
  referencePoint: string;
  pontosCalculados: number;
  pointsAwarded: number;
  status: string;
  userId: string;
  collectorId: string;
  
  materials: { [key: string]: number };
  
  dataCriacao?: number;
  recicladorId?: string;
  coletorId?: string;
  materiais?: { [key: string]: number };
  endereco?: string;
  pontosGanhos?: number;
  
  pontosReciclador?: number;
}

interface Empresa {
  id: string;
  nome: string;
  endereco: string;
  cidade: string;
  logoUrl: string;
  cep: string;
  enderecoCompleto?: string;
  materiais?: { [key: string]: number };
}

interface VeiculoPendente {
  id: string;
  userId: string;
  userEmail: string;
  nome: string;
  email: string;
  proprietario: string;
  cpf: string;
  placa: string;
  chassi: string;
  renavam: string;
  status: string;
  veiculoValidado?: boolean;
  veiculo?: { proprietario: string; placa: string; cpf: string; chassi?: string; renavam?: string };
}

interface ResgatePendente {
  id: string;
  createdAt: number;
  userEmail: string;
  userNome: string;
  userId: string;
  valorReais: number;   
  pontosGP: number;     
  chavePix: string;
  status: string;
  dataCriacao?: number;
  usuarioId?: string;
  pontosResgatados?: number;
  valor?: number;
}

@Component({
  selector: 'app-admin-painel',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './admin-painel.html',
  styleUrls: ['./admin-painel.css'],
})
export class AdminPainel implements OnInit, OnDestroy {
  private authService = inject(AuthService);
  private fb = inject(FormBuilder);
  private router = inject(Router);

  currentView = signal<'pedidos' | 'empresas' | 'veiculos' | 'resgates'>('pedidos');

  pedidosParaAvaliar: WritableSignal<Pedido[]> = signal([]);
  pedidoSelecionado = signal<Pedido | null>(null);
  isLoadingPedidos = signal(true);

  empresasParceiras: WritableSignal<Empresa[]> = signal([]);
  empresaForm: FormGroup;
  isLoadingEmpresas = signal(true);

  veiculosPendentes: WritableSignal<VeiculoPendente[]> = signal([]);
  veiculoSelecionado = signal<VeiculoPendente | null>(null);
  isLoadingVeiculos = signal(true);

  resgatesPendentes: WritableSignal<ResgatePendente[]> = signal([]);
  resgateSelecionado = signal<ResgatePendente | null>(null);
  isLoadingResgates = signal(true);

  isProcessing = signal(false);
  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);
  isAdmin = signal(false);

  constructor() {
    this.empresaForm = this.fb.group({
      nome: ['', Validators.required],
      logoUrl: [''],
      endereco: ['', Validators.required],   
      cep: ['', [Validators.required, Validators.pattern(/^\d{5}-?\d{3}$/)]],
      cidade: ['', Validators.required],     
      
      aceitaVidro: [true],
      aceitaPapel: [true],
      aceitaPlastico: [true],
      aceitaMetal: [true],
    });

    effect(() => {
      const user = this.authService.currentUser();
      const userType = this.authService.currentUserType();
      const ready = this.authService.authReady();
      if (ready) {
        if (user && userType === 'ADMIN') {
          this.isAdmin.set(true);
          this.carregarTudo();
        } else {
          this.isAdmin.set(false);
          if (user) this.router.navigate(['/']);
          else this.router.navigate(['/login']);
        }
      }
    });
  }

  ngOnInit() {}

  carregarTudo() {
    this.carregarPedidos();
    this.carregarEmpresas();
    this.carregarVeiculos();
    this.carregarResgates();
  }


  setView(view: 'pedidos' | 'empresas' | 'veiculos' | 'resgates') {
    this.currentView.set(view);
    this.pedidoSelecionado.set(null);
    this.veiculoSelecionado.set(null);
    this.resgateSelecionado.set(null);
    this.errorMessage.set(null);
    this.successMessage.set(null);
    switch (view) {
      case 'pedidos':  this.carregarPedidos();  break;
      case 'veiculos': this.carregarVeiculos(); break; 
      case 'resgates': this.carregarResgates(); break;
      case 'empresas': this.carregarEmpresas(); break;
    }
  }

  voltarParaLista() {
    this.pedidoSelecionado.set(null);
    this.veiculoSelecionado.set(null);
    this.resgateSelecionado.set(null);
  }


  async carregarPedidos() {
    this.isLoadingPedidos.set(true);
    try {
      const data = await this.authService.get<any[]>('/api/admin/pedidos/finalizados');
      
      this.pedidosParaAvaliar.set(
        data.filter(p => p.status === 'AGUARDANDO_VALIDACAO').map(p => this.normalizarPedido(p))
      );
    } catch {
      this.errorMessage.set('Erro ao carregar pedidos.');
    } finally {
      this.isLoadingPedidos.set(false);
    }
  }

  private normalizarPedido(p: any): Pedido {
    return {
      ...p,
      createdAt: p.dataCriacao ?? 0,
      fullAddress: p.endereco ?? '',
      cep: p.cep ?? '',
      referencePoint: p.descricao ?? '',
      pontosCalculados: p.pontosGanhos ?? 0,
      pointsAwarded: p.pontosGanhos ?? 0,
      
      pontosReciclador: p.pontosReciclador ?? 0,
      userId: p.recicladorId ?? p.userId ?? '',
      collectorId: p.coletorId ?? p.collectorId ?? '',
      
      materials: p.materiais ?? p.materials ?? {},
    };
  }

  selecionarPedido(pedido: Pedido) {
    this.pedidoSelecionado.set(pedido);
    this.successMessage.set(null);
    this.errorMessage.set(null);
  }


  async aprovarPedido(pedido: Pedido) {
    this.isProcessing.set(true);
    this.errorMessage.set(null);
    try {
      await this.authService.putText(`/api/admin/pedidos/${pedido.id}/validar-coleta?aprovado=true`, {});
      this.successMessage.set('Pedido aprovado e pontos distribuídos!');
      this.voltarParaLista();
      this.carregarPedidos();
    } catch {
      this.errorMessage.set('Erro ao aprovar o pedido.');
    } finally {
      this.isProcessing.set(false);
    }
  }

  async rejeitarPedido(pedidoId: string) {
    this.isProcessing.set(true);
    this.errorMessage.set(null);
    try {
      await this.authService.putText(`/api/admin/pedidos/${pedidoId}/validar-coleta?aprovado=false`, {});
      this.successMessage.set('Pedido rejeitado.');
      this.voltarParaLista();
      this.carregarPedidos();
    } catch {
      this.errorMessage.set('Erro ao rejeitar o pedido.');
    } finally {
      this.isProcessing.set(false);
    }
  }


  async carregarEmpresas() {
    this.isLoadingEmpresas.set(true);
    try {
      const data = await this.authService.get<any[]>('/api/admin/empresas');
      this.empresasParceiras.set(data.map(e => {
        const partes = (e.enderecoCompleto ?? '').split(',');
        return {
          ...e,
          endereco: e.enderecoCompleto ?? '',
          cidade: partes.length > 1 ? partes[partes.length - 1].trim() : '',
          logoUrl: e.logoUrl ?? '',
        } as Empresa;
      }));
    } catch {
      this.errorMessage.set('Erro ao carregar empresas.');
    } finally {
      this.isLoadingEmpresas.set(false);
    }
  }

  async onSubmitEmpresa() {
    this.empresaForm.markAllAsTouched();
    if (this.empresaForm.invalid) { this.errorMessage.set('Preencha todos os campos da empresa.'); return; }

    const fv = this.empresaForm.value;

    
    const PONTOS_FIXOS: { [key: string]: number } = { vidro: 20, papel: 40, plastico: 60, metal: 100 };
    const materiaisMap: { [key: string]: number } = {};
    if (fv.aceitaVidro)    materiaisMap['vidro']    = PONTOS_FIXOS['vidro'];
    if (fv.aceitaPapel)    materiaisMap['papel']    = PONTOS_FIXOS['papel'];
    if (fv.aceitaPlastico) materiaisMap['plastico'] = PONTOS_FIXOS['plastico'];
    if (fv.aceitaMetal)    materiaisMap['metal']    = PONTOS_FIXOS['metal'];

    if (Object.keys(materiaisMap).length === 0) {
      this.errorMessage.set('Selecione pelo menos um material aceito pela empresa.');
      return;
    }

    this.isProcessing.set(true);
    this.errorMessage.set(null);
    try {
      await this.authService.post('/api/admin/empresas', {
        nome: fv.nome,
        enderecoCompleto: `${fv.endereco}, ${fv.cidade}`,
        cep: fv.cep,
        logoUrl: fv.logoUrl ?? '',
        materiais: materiaisMap,
      });
      this.successMessage.set(`Empresa "${fv.nome}" adicionada!`);
      this.empresaForm.reset({
        nome: '', logoUrl: '', endereco: '', cep: '', cidade: '',
        aceitaVidro: true, aceitaPapel: true, aceitaPlastico: true, aceitaMetal: true,
      });
      this.carregarEmpresas();
    } catch {
      this.errorMessage.set('Erro ao salvar a empresa.');
    } finally {
      this.isProcessing.set(false);
    }
  }

  async deleteEmpresa(empresaId: string, empresaNome: string) {
    if (!confirm(`Excluir a empresa "${empresaNome}"?`)) return;
    this.isProcessing.set(true);
    try {
      await this.authService.delete(`/api/admin/empresas/${empresaId}`);
      this.successMessage.set(`Empresa "${empresaNome}" excluída!`);
      this.carregarEmpresas();
    } catch {
      this.errorMessage.set('Erro ao excluir a empresa.');
    } finally {
      this.isProcessing.set(false);
    }
  }


  async carregarVeiculos() {
    this.isLoadingVeiculos.set(true);
    try {
      const data = await this.authService.get<any[]>('/api/admin/usuarios/veiculos-pendentes');
      this.veiculosPendentes.set(data.map(u => ({
        ...u,
        id: u.id ?? '',
        userId: u.id ?? '',
        userEmail: u.email ?? '',
        nome: u.nome ?? '',
        email: u.email ?? '',
        proprietario: u.veiculo?.proprietario ?? '',
        placa: u.veiculo?.placa ?? '',
        cpf: u.veiculo?.cpf ?? '',
       
        chassi: u.veiculo?.chassi ?? '',
        renavam: u.veiculo?.renavam ?? '',
        status: u.veiculoValidado ? 'VALIDADO' : 'PENDENTE',
      } as VeiculoPendente)));
    } catch {
      this.errorMessage.set('Erro ao carregar veículos.');
    } finally {
      this.isLoadingVeiculos.set(false);
    }
  }

  selecionarVeiculo(veiculo: VeiculoPendente) {
    this.veiculoSelecionado.set(veiculo);
    this.successMessage.set(null);
    this.errorMessage.set(null);
  }

 
  async aprovarVeiculo(veiculo: VeiculoPendente) {
    this.isProcessing.set(true);
    try {
      await this.authService.putText(`/api/admin/usuarios/${veiculo.userId}/validar-veiculo`, {});
      this.successMessage.set('Veículo aprovado com sucesso!');
    
      this.veiculosPendentes.update(list => list.filter(v => v.userId !== veiculo.userId));
      this.voltarParaLista();
      this.carregarVeiculos();
    } catch {
      this.errorMessage.set('Erro ao aprovar o veículo.');
    } finally {
      this.isProcessing.set(false);
    }
  }

  async rejeitarVeiculo(veiculo: VeiculoPendente) {
    this.isProcessing.set(true);
    try {
      await this.authService.putText(`/api/admin/usuarios/${veiculo.userId}/rejeitar-veiculo`, {});
      this.successMessage.set('Veículo rejeitado.');
      this.voltarParaLista();
      this.carregarVeiculos();
    } catch {
      this.errorMessage.set('Erro ao rejeitar o veículo.');
    } finally {
      this.isProcessing.set(false);
    }
  }

 
  async carregarResgates() {
    this.isLoadingResgates.set(true);
    try {
      const data = await this.authService.get<any[]>('/api/admin/resgates/pendentes');
      this.resgatesPendentes.set(data.map(r => ({
        ...r,
        createdAt:   r.dataCriacao      ?? 0,
        userId:      r.usuarioId        ?? '',
        
        userEmail:   r.userEmail        ?? 'Email não disponível',
        userNome:    r.userNome         ?? '',
        
        valorReais:  r.valor            ?? 0,
        pontosGP:    r.pontosResgatados ?? 0,
        chavePix:    r.chavePix         ?? '',
      } as ResgatePendente)));
    } catch {
      this.errorMessage.set('Erro ao carregar resgates.');
    } finally {
      this.isLoadingResgates.set(false);
    }
  }

  selecionarResgate(resgate: ResgatePendente) {
    this.resgateSelecionado.set(resgate);
    this.successMessage.set(null);
    this.errorMessage.set(null);
  }


  async aprovarResgate(resgate: ResgatePendente) {
    this.isProcessing.set(true);
    try {
      await this.authService.putText(`/api/admin/resgates/${resgate.id}/pagar`, {});
      this.successMessage.set('Resgate marcado como PAGO!');
      this.voltarParaLista();
      this.carregarResgates();
    } catch {
      this.errorMessage.set('Erro ao aprovar o resgate.');
    } finally {
      this.isProcessing.set(false);
    }
  }


  async rejeitarResgate(resgate: ResgatePendente) {
    this.isProcessing.set(true);
    this.errorMessage.set(null);
    try {
      await this.authService.putText(`/api/admin/resgates/${resgate.id}/rejeitar`, {});
      this.successMessage.set(`Resgate rejeitado. ${resgate.pontosGP} GP devolvidos ao usuário.`);
      this.voltarParaLista();
      this.carregarResgates();
    } catch {
      this.errorMessage.set('Erro ao rejeitar o resgate.');
    } finally {
      this.isProcessing.set(false);
    }
  }

  
  formatTimestamp(ts: number | undefined): string {
    if (!ts) return 'Data N/D';
    return new Date(ts).toLocaleDateString('pt-BR', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  }

  formatStatus(status: string | undefined): string {
    switch (status) {
      case 'DISPONIVEL': return 'Disponível';
      case 'EM_ANDAMENTO': return 'Em Andamento';
      case 'FINALIZADO': return 'Aguardando Aprovação';
      case 'APROVADO': return 'Aprovado';
      case 'REJEITADO': return 'Rejeitado';
      case 'PENDENTE': return 'Pendente';
      case 'VALIDADO': return 'Validado';
      default: return status ?? 'N/A';
    }
  }

  formatMateriais(materiais: { [key: string]: number } | undefined): string[] {
    if (!materiais) return ['N/D'];
    return Object.keys(materiais).map(k => k.charAt(0).toUpperCase() + k.slice(1));
  }

 
  formatMateriaisDetalhado(materiais: { [key: string]: number } | undefined): string[] {
    if (!materiais || Object.keys(materiais).length === 0) return ['Sem materiais informados'];
    return Object.entries(materiais)
      .filter(([, qty]) => qty > 0)
      .map(([k, qty]) => {
        const nome = k.charAt(0).toUpperCase() + k.slice(1);
        return `${nome} — ${qty} ${qty === 1 ? 'saco' : 'sacos'}`;
      });
  }

  get ef() { return this.empresaForm.controls; }
  ngOnDestroy() {}
}
