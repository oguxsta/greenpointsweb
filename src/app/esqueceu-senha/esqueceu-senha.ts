import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../auth.service/auth.service';

@Component({
  selector: 'app-esqueceu-senha',
  standalone: true,
  imports: [RouterLink, CommonModule, ReactiveFormsModule],
  templateUrl: './esqueceu-senha.html',
  styleUrl: './esqueceu-senha.css',
})
export class EsqueceuSenha {
  private authService = inject(AuthService);
  private fb = inject(FormBuilder);

 
  etapa = signal<1 | 2>(1);
  emailUsado = signal('');

  emailForm: FormGroup;
  redefinirForm: FormGroup;

  isLoading = signal(false);
  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);

  constructor() {
    this.emailForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
    });
    this.redefinirForm = this.fb.group({
      token: ['', [Validators.required, Validators.minLength(6)]],
      novaSenha: ['', [Validators.required, Validators.minLength(6)]],
    });
  }

  get email() { return this.emailForm.get('email'); }
  get token() { return this.redefinirForm.get('token'); }
  get novaSenha() { return this.redefinirForm.get('novaSenha'); }

  async onSubmitEmail() {
    this.emailForm.markAllAsTouched();
    if (this.emailForm.invalid) return;
    this.isLoading.set(true);
    this.errorMessage.set(null);
    try {
      await this.authService.solicitarRecuperacaoSenha(this.emailForm.value.email);
      this.emailUsado.set(this.emailForm.value.email);
      this.etapa.set(2);
      this.successMessage.set('Código enviado! Verifique o console do servidor (ambiente local).');
    } catch (error: any) {
      this.errorMessage.set(error.message?.includes('não encontrado')
        ? 'Nenhuma conta encontrada com este e-mail.'
        : 'Erro ao solicitar recuperação.');
    } finally {
      this.isLoading.set(false);
    }
  }

  async onSubmitRedefinir() {
    this.redefinirForm.markAllAsTouched();
    if (this.redefinirForm.invalid) return;
    this.isLoading.set(true);
    this.errorMessage.set(null);
    try {
      await this.authService.redefinirSenha(
        this.emailUsado(),
        this.redefinirForm.value.token,
        this.redefinirForm.value.novaSenha
      );
      this.successMessage.set('Senha redefinida com sucesso! Você já pode fazer login.');
      this.etapa.set(1);
      this.emailForm.reset();
      this.redefinirForm.reset();
    } catch (error: any) {
      this.errorMessage.set('Código inválido ou expirado. Tente novamente.');
    } finally {
      this.isLoading.set(false);
    }
  }

  voltarEtapa1() {
    this.etapa.set(1);
    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.redefinirForm.reset();
  }
}
