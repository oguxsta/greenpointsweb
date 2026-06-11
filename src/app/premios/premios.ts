import { Component, OnInit, OnDestroy, inject, signal, WritableSignal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import * as QRCode from 'qrcode';
import { AuthService } from '../auth.service/auth.service';


interface Premio {
  id: number;
  nome: string;   
  custo: number;  
  logo: string;   
  sigla?: string;
  desconto?: string;
  custoPontos?: number;
  parceiro?: string;
  url?: string;
}

interface Voucher { nome: string; codigo: string; }

@Component({
  selector: 'app-premios',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './premios.html',
  styleUrls: ['./premios.css'],
})
export class Premios implements OnInit, OnDestroy {
  private authService = inject(AuthService);
  private router = inject(Router);

  private recicladorId: string | null = null;

  premios: WritableSignal<Premio[]> = signal([]);
  isLoggedIn = signal(false);
  isRecycler = signal(false);
  totalPontos = signal(0);
  isLoadingPremios = signal(true);

  premioSelecionado = signal<Premio | null>(null);
  voucherGerado = signal<Voucher | null>(null);
  qrCodeUrl = signal('');
  isLoading = signal(false);
  pontosInsuficientes = signal(false);
  errorMessage = signal<string | null>(null);

  constructor() {
    effect(() => {
      const user = this.authService.currentUser();
      const userType = this.authService.currentUserType();
      const ready = this.authService.authReady();
      if (ready) {
        if (user) {
          this.isLoggedIn.set(true);
          if (userType === 'RECICLADOR') {
            this.recicladorId = user.id;
            this.isRecycler.set(true);
            this.totalPontos.set(this.authService.pontosReciclador());
            this.carregarPremios();
          } else {
            this.isRecycler.set(false);
            this.isLoadingPremios.set(false);
          }
        } else {
          this.isLoggedIn.set(false);
          this.isRecycler.set(false);
          this.isLoadingPremios.set(false);
        }
      }
    });
  }

  ngOnInit() {
   
    this.authService.refreshSaldo();
  }

  async carregarPremios() {
    this.isLoadingPremios.set(true);
    try {
      const data = await this.authService.get<any[]>('/api/reciclador/premios');
      
      this.premios.set(data.map(p => ({
        ...p,
        nome: p.parceiro ?? p.nome ?? 'Prêmio',
        custo: p.custoPontos ?? p.custo ?? 0,
        logo: p.url ?? p.logo ?? '',
      } as Premio)));
    } catch {
      this.errorMessage.set('Erro ao carregar prêmios.');
    } finally {
      this.isLoadingPremios.set(false);
    }
  }

  abrirModalConfirmacao(premio: Premio) {
    if (!this.isLoggedIn() || !this.isRecycler()) {
      if (!this.isLoggedIn()) this.router.navigate(['/login']);
      return;
    }
    this.voucherGerado.set(null);
    this.qrCodeUrl.set('');
    this.errorMessage.set(null);
    this.premioSelecionado.set(premio);
    this.pontosInsuficientes.set(this.totalPontos() < premio.custo);
  }

  fecharModais() {
    this.premioSelecionado.set(null);
    this.voucherGerado.set(null);
    this.qrCodeUrl.set('');
    this.isLoading.set(false);
  }

  async confirmarResgate() {
    const premio = this.premioSelecionado();
    if (!premio || this.pontosInsuficientes() || !this.recicladorId) return;

    this.isLoading.set(true);
    this.errorMessage.set(null);
    try {
      const resp: any = await this.authService.post(
        `/api/reciclador/${this.recicladorId}/resgatar-premio/${premio.id}`, {}
      );
      const codigo = resp.codigoVoucher ?? resp.codigo ?? 'VOUCHER';
      this.qrCodeUrl.set(await QRCode.toDataURL(codigo, { width: 220 }));
      this.voucherGerado.set({ nome: premio.nome, codigo });
      this.authService.pontosReciclador.update(p => p - premio.custo);
      this.totalPontos.set(this.authService.pontosReciclador());
      this.premioSelecionado.set(null);
    } catch (e: any) {
      this.errorMessage.set(e.message?.includes('insuficiente') ? 'Saldo insuficiente.' : 'Erro ao resgatar o prêmio.');
    } finally {
      this.isLoading.set(false);
    }
  }

  ngOnDestroy() {}
}
