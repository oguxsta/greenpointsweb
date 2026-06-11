import { Component, OnInit, OnDestroy, inject, signal, WritableSignal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../auth.service/auth.service';


interface ResgateItem {
  id: string;
  createdAt: number;      
  valorResgatado: number; 
  status: string;
  chavePix: string;
  
  dataCriacao?: number;
  pontosResgatados?: number;
  valor?: number;
}

@Component({
  selector: 'app-resgate',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './resgate.html',
  styleUrls: ['./resgate.css'],
})
export class Resgate implements OnInit, OnDestroy {
  private authService = inject(AuthService);
  private fb = inject(FormBuilder);
  private router = inject(Router);

  private coletorId: string | null = null;

  resgateForm: FormGroup;
  pontosColetor = this.authService.pontosColetor;
  historicoResgates: WritableSignal<ResgateItem[]> = signal([]);

  isLoading = signal(true);
  isProcessing = signal(false);
  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);

  constructor() {
    this.resgateForm = this.fb.group({
      valor: [null, [Validators.required, Validators.min(1)]],
      pontos: [null, [Validators.required, Validators.min(1)]],
      chavePix: ['', [Validators.required, Validators.minLength(5)]],
    });

    effect(() => {
      const user = this.authService.currentUser();
      const userType = this.authService.currentUserType();
      const ready = this.authService.authReady();
      if (ready) {
        if (user && userType === 'COLETOR') {
          this.coletorId = user.id;
          this.carregarHistorico(user.id);
        } else {
          this.isLoading.set(false);
          if (user && userType !== 'COLETOR') this.router.navigate(['/']);
          else this.router.navigate(['/login']);
        }
      }
    });
  }

  ngOnInit() {
    
    this.authService.refreshSaldo();
  }

  async carregarHistorico(uid: string) {
    this.isLoading.set(true);
    try {
      const data = await this.authService.get<any[]>(`/api/coletor/${uid}/transferencias`);
      
      this.historicoResgates.set(
        data.map(r => ({
          ...r,
          createdAt: r.dataCriacao ?? 0,
          valorResgatado: r.pontosResgatados ?? r.valor ?? 0,
          chavePix: r.chavePix ?? '',
        } as ResgateItem))
        .sort((a, b) => b.createdAt - a.createdAt)
      );
    } catch {
      this.errorMessage.set('Erro ao carregar o histórico de resgates.');
    } finally {
      this.isLoading.set(false);
    }
  }

  async onSubmitResgate() {
    if (!this.coletorId) { this.errorMessage.set('Sessão inválida.'); return; }
    this.resgateForm.markAllAsTouched();
    if (this.resgateForm.invalid) { this.errorMessage.set('Preencha o formulário corretamente.'); return; }

    const { valor, pontos, chavePix } = this.resgateForm.value;
    if (pontos > this.pontosColetor()) { this.errorMessage.set('Saldo de pontos insuficiente.'); return; }

    this.isProcessing.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    try {
      await this.authService.postText(`/api/coletor/${this.coletorId}/resgatar-pix`, {
        pontos, valor, chavePix,
      });
      this.authService.pontosColetor.update(p => p - pontos);
      this.successMessage.set(`Resgate de ${pontos} pontos solicitado com sucesso!`);
      this.resgateForm.reset();
      this.carregarHistorico(this.coletorId!);
    } catch {
      this.errorMessage.set('Erro ao processar o pedido. Tente novamente.');
    } finally {
      this.isProcessing.set(false);
    }
  }

  formatTimestamp(ts: number | undefined): string {
    if (!ts) return 'Data N/D';
    return new Date(ts).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  get f() { return this.resgateForm.controls; }
  ngOnDestroy() {}
}
