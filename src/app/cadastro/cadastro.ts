import { Component, OnInit, inject } from '@angular/core';
import {
  FormBuilder, FormGroup, Validators, ReactiveFormsModule,
  AbstractControl, ValidationErrors,
} from '@angular/forms';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../auth.service/auth.service';

function passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
  const password = control.get('senha')?.value;
  const confirmPassword = control.get('confirmSenha')?.value;
  return password === confirmPassword ? null : { passwordMismatch: true };
}

@Component({
  selector: 'app-cadastro',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './cadastro.html',
  styleUrls: ['./cadastro.css'],
})
export class Cadastro implements OnInit {
  cadastroForm: FormGroup;
  isLoading = false;
  errorMessage: string | null = null;

  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private authService = inject(AuthService);

  constructor() {
    this.cadastroForm = this.fb.group(
      {
        tipoConta: ['RECICLADOR', Validators.required],
        nome: ['', [Validators.required, Validators.minLength(2)]],
        email: ['', [Validators.required, Validators.email]],
        senha: ['', [Validators.required, Validators.minLength(6)]],
        confirmSenha: ['', Validators.required],
      },
      { validators: passwordMatchValidator }
    );
  }

  ngOnInit() {
    
    this.route.queryParamMap.subscribe(params => {
      const tipo = params.get('tipo');
      if (tipo === 'empresa') {
        this.cadastroForm.patchValue({ tipoConta: 'EMPRESA' });
      }
    });
  }

  
  selecionarEmpresa(): void {
    this.cadastroForm.patchValue({ tipoConta: 'EMPRESA' });
    
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  get isEmpresa(): boolean {
    return this.cadastroForm.get('tipoConta')?.value === 'EMPRESA';
  }

  async onSubmit() {
    if (this.cadastroForm.invalid) {
      this.cadastroForm.markAllAsTouched();
      return;
    }
    this.isLoading = true;
    this.errorMessage = null;
    const { nome, email, senha, tipoConta } = this.cadastroForm.value;
    try {
      await this.authService.register(nome, email, senha, tipoConta);
      await this.authService.login(email, senha);
      this.isLoading = false;
      if      (tipoConta === 'RECICLADOR') this.router.navigate(['/telareciclador']);
      else if (tipoConta === 'COLETOR')    this.router.navigate(['/telacoletor']);
      else if (tipoConta === 'EMPRESA')    this.router.navigate(['/validar-coleta']);
      else                                 this.router.navigate(['/']);
    } catch (error: any) {
      this.isLoading = false;
      if (error.code === 400) this.errorMessage = 'Este e-mail já está em uso.';
      else this.errorMessage = 'Ocorreu um erro ao criar a conta. Tente novamente.';
    }
  }

  get nome()        { return this.cadastroForm.get('nome'); }
  get email()       { return this.cadastroForm.get('email'); }
  get senha()       { return this.cadastroForm.get('senha'); }
  get confirmSenha(){ return this.cadastroForm.get('confirmSenha'); }
  get tipoConta()   { return this.cadastroForm.get('tipoConta'); }
}
