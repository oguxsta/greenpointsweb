import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../auth.service/auth.service';

interface ResultadoValidacao {
  mensagem: string;
  pontosReciclador: number;
  pontosColetor: number;
}

@Component({
  selector: 'app-validar-coleta',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './validar-coleta.html',
  styleUrls: ['./validar-coleta.css'],
})
export class ValidarColeta {
  private authService = inject(AuthService);

  codigo = '';
  isLoading = signal(false);
  errorMessage = signal<string | null>(null);
  resultado = signal<ResultadoValidacao | null>(null);

  get nomeEmpresa(): string {
    return this.authService.currentUser()?.nome ?? 'Empresa';
  }

  onCodigoInput(valor: string) {
    
    this.codigo = valor.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  }

  async validar() {
    if (this.codigo.trim().length < 6) {
      this.errorMessage.set('Informe o código completo de 6 caracteres.');
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.resultado.set(null);

    try {
      const resposta = await this.authService.putText(
        `/api/coletor/pedidos/validar-codigo?codigo=${this.codigo.trim()}`,
        {}
      );

      
      const matchRec = resposta.match(/Reciclador:\s*\+(\d+)/);
      const matchCol = resposta.match(/Coletor:\s*\+(\d+)/);

      this.resultado.set({
        mensagem: resposta,
        pontosReciclador: matchRec ? parseInt(matchRec[1]) : 0,
        pontosColetor:    matchCol ? parseInt(matchCol[1]) : 0,
      });

      this.codigo = '';
    } catch (e: any) {
      const msg = e.message ?? '';
      if (msg.includes('404') || msg.toLowerCase().includes('inválido')) {
        this.errorMessage.set('Código inválido, expirado ou já utilizado.');
      } else if (msg.includes('400')) {
        this.errorMessage.set('Esta coleta não está pendente de validação.');
      } else {
        this.errorMessage.set('Erro ao validar. Verifique o código e tente novamente.');
      }
    } finally {
      this.isLoading.set(false);
    }
  }

  novaValidacao() {
    this.resultado.set(null);
    this.errorMessage.set(null);
    this.codigo = '';
  }

  logout() {
    this.authService.logout();
  }
}
