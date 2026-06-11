import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../auth.service/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrls: ['./login.css'],
})
export class Login implements OnInit {
  loginForm: FormGroup;
  isLoading = false;
  errorMessage: string | null = null;

  private fb = inject(FormBuilder);
  private router = inject(Router);
  private authService = inject(AuthService);

  constructor() {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      senha: ['', [Validators.required]],
    });
  }

  ngOnInit() {}

  async onSubmit() {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }
    this.isLoading = true;
    this.errorMessage = null;
    const { email, senha } = this.loginForm.value;
    try {
      const user = await this.authService.login(email, senha);
      const perfil = user.perfil?.toUpperCase();
      if (perfil === 'RECICLADOR') this.router.navigate(['/telareciclador']);
      else if (perfil === 'COLETOR') this.router.navigate(['/telacoletor']);
      else if (perfil === 'ADMIN') this.router.navigate(['/admin-painel']);
      else if (perfil === 'EMPRESA') this.router.navigate(['/validar-coleta']);
      else this.router.navigate(['/']);
    } catch (error: any) {
      this.isLoading = false;
      if (error.code === 404) this.errorMessage = 'E-mail não encontrado.';
      else if (error.code === 401) this.errorMessage = 'Senha incorreta. Tente novamente.';
      else this.errorMessage = 'Ocorreu um erro ao fazer o login.';
    }
  }

  get email() { return this.loginForm.get('email'); }
  get senha() { return this.loginForm.get('senha'); }
}
