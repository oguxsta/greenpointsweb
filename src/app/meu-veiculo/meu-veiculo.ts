import { Component, OnInit, OnDestroy, inject, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../auth.service/auth.service';

@Component({
  selector: 'app-meu-veiculo',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './meu-veiculo.html',
  styleUrls: ['./meu-veiculo.css'],
})
export class MeuVeiculo implements OnInit, OnDestroy {
  private authService = inject(AuthService);
  private fb = inject(FormBuilder);
  private router = inject(Router);

  private userId: string | null = null;

  vehicleForm: FormGroup;
  currentVehicleStatus = signal<string | null>(null);
  isLoading = signal(true);
  isSaving = signal(false);
  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);

  constructor() {
    
    this.vehicleForm = this.fb.group({
      proprietario: ['', Validators.required],
      cpf: ['', [Validators.required, Validators.pattern(/^\d{3}\.?\d{3}\.?\d{3}-?\d{2}$/)]],
      placa: ['', [Validators.required, Validators.pattern(/^[A-Z]{3}-?\d{1}[A-Z0-9]{1}\d{2}$/i)]],
      chassi: ['', [Validators.required, Validators.minLength(11)]],
      renavam: ['', [Validators.required, Validators.minLength(9)]],
    });

    effect(() => {
      const user = this.authService.currentUser();
      const userType = this.authService.currentUserType();
      const ready = this.authService.authReady();
      if (ready) {
        if (user && userType === 'COLETOR') {
          this.userId = user.id;
          this.loadVehicleData();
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

  async loadVehicleData() {
    if (!this.userId) return;
    this.isLoading.set(true);
    try {
      const data: any = await this.authService.get(`/api/coletor/${this.userId}/veiculo`);
      this.vehicleForm.patchValue({
        proprietario: data.proprietario ?? '',
        cpf: data.cpf ?? '',
        placa: data.placa ?? '',
        chassi: data.chassi ?? '',
        renavam: data.renavam ?? '',
      });

      
      const validado = this.authService.currentUser()?.veiculoValidado ?? false;
      this.currentVehicleStatus.set(validado ? 'VALIDADO' : 'PENDENTE');

      
      const incompleto = !data.chassi || !data.renavam;
      if (validado || !incompleto) {
        this.vehicleForm.disable();
      } else {
        this.vehicleForm.enable();
      }
    } catch (e: any) {
      
      if (e.message && !e.message.includes('404') && !e.message.includes('Not Found')) {
        this.errorMessage.set('Erro ao carregar dados do veículo.');
      }
    } finally {
      this.isLoading.set(false);
    }
  }

  get f() { return this.vehicleForm.controls; }

  async onSubmit() {
    if (!this.userId) return;
    this.vehicleForm.markAllAsTouched();
    if (this.vehicleForm.invalid) {
      this.errorMessage.set('Preencha todos os campos obrigatórios corretamente.');
      return;
    }
    this.isSaving.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    try {
      await this.authService.postText(`/api/coletor/${this.userId}/veiculo`, {
        proprietario: this.vehicleForm.value.proprietario,
        cpf: this.vehicleForm.value.cpf,
        placa: this.vehicleForm.value.placa,
        
        chassi: this.vehicleForm.value.chassi,
        renavam: this.vehicleForm.value.renavam,
      });
      this.successMessage.set('Veículo enviado para validação! Aguarde a aprovação do admin.');
      this.currentVehicleStatus.set('PENDENTE');
      this.vehicleForm.disable();
    } catch {
      this.errorMessage.set('Ocorreu um erro ao salvar os dados do veículo.');
    } finally {
      this.isSaving.set(false);
    }
  }

  ngOnDestroy() {}
}
