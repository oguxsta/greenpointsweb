import { Component, OnInit, OnDestroy, inject, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../auth.service/auth.service';

interface Materiais { vidro: number; papel: number; plastico: number; metal: number; }

const POINTS_MAP: Record<keyof Materiais, number> = {
  vidro: 20, papel: 40, plastico: 60, metal: 100,
};

const CLOUDINARY_CLOUD = 'dhvmgbkky';
const CLOUDINARY_PRESET = 'greenpoints';

@Component({
  selector: 'app-registrar-reciclagem',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule],
  templateUrl: './registrar-reciclagem.html',
  styleUrls: ['./registrar-reciclagem.css'],
})
export class RegistrarReciclagem implements OnInit, OnDestroy {
  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private fb = inject(FormBuilder);

  registroForm: FormGroup;
  materiaisKeys: (keyof Materiais)[] = ['vidro', 'papel', 'plastico', 'metal'];

  isLoading = signal(true);
  isSaving = signal(false);
  isLoadingCep = signal(false);
  isUploadingFoto = signal(false);
  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);
  totalPontos = signal(0);
  fotoUrl = signal<string | null>(null);
  fotoPreview = signal<string | null>(null);

  userId: string | null = null;
  isEditMode = false;
  editItemId: string | null = null;
  private cepDebounceTimeout: any = null;
  
  private pedidoLat: number | null = null;
  private pedidoLon: number | null = null;

  constructor() {
    this.registroForm = this.fb.group({
      cep: ['', [Validators.required, Validators.pattern(/^\d{5}-?\d{3}$/)]],
      endereco: [{ value: '', disabled: true }, Validators.required],
      pontoReferencia: [''],
      materiais: this.fb.group({
        vidro:    [0, [Validators.required, Validators.min(0)]],
        papel:    [0, [Validators.required, Validators.min(0)]],
        plastico: [0, [Validators.required, Validators.min(0)]],
        metal:    [0, [Validators.required, Validators.min(0)]],
      }),
    });

    this.registroForm.get('materiais')?.valueChanges.subscribe(v => this.calcularPontos(v));

    effect(() => {
      const user = this.authService.currentUser();
      const userType = this.authService.currentUserType();
      const ready = this.authService.authReady();
      if (ready) {
        if (user && (userType === 'RECICLADOR' || userType === 'ADMIN')) {
          this.userId = user.id;
          const idParam = this.route.snapshot.paramMap.get('id');
          if (idParam) {
            this.editItemId = idParam;
            this.isEditMode = true;
            this.loadDataForEdit(idParam);
          } else {
            this.isLoading.set(false);
          }
        } else {
          this.isLoading.set(false);
          this.router.navigate(['/login']);
        }
      }
    });
  }

  ngOnInit() {}

  get f() { return this.registroForm.controls; }
  get fMateriais() { return this.registroForm.get('materiais') as FormGroup; }

  calcularPontos(materiais: Materiais) {
    let total = 0;
    for (const key of this.materiaisKeys) total += (materiais[key] || 0) * POINTS_MAP[key];
    this.totalPontos.set(total);
  }

  onCepChange(event: Event) {
    const cep = (event.target as HTMLInputElement).value;
    this.f['endereco'].setValue('');
    clearTimeout(this.cepDebounceTimeout);
    if (cep.replace(/\D/g, '').length === 8) {
      this.isLoadingCep.set(true);
      this.cepDebounceTimeout = setTimeout(() => this.buscarCep(cep), 800);
    }
  }

  async buscarCep(cep: string) {
    const cepLimpo = cep.replace(/\D/g, '');
    if (cepLimpo.length !== 8) { this.isLoadingCep.set(false); return; }
    try {
      const res = await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`);
      const data = await res.json();
      if (data.erro) throw new Error('CEP não encontrado');
      const enderecoTexto = `${data.logradouro}, ${data.bairro} - ${data.localidade}/${data.uf}`;
      this.f['endereco'].setValue(enderecoTexto);
      this.f['endereco'].setErrors(null);

      
      try {
        const query = encodeURIComponent(`${enderecoTexto}, Brasil`);
        const nomRes = await fetch(
          `https://nominatim.openstreetmap.org/search?q=${query}&format=json&limit=1`,
          { headers: { 'Accept-Language': 'pt-BR' } }
        );
        const nomData = await nomRes.json();
        if (nomData.length > 0) {
          this.pedidoLat = parseFloat(nomData[0].lat);
          this.pedidoLon = parseFloat(nomData[0].lon);
        }
      } catch {
        
        this.pedidoLat = null;
        this.pedidoLon = null;
      }
    } catch {
      this.f['endereco'].setErrors({ cepNaoEncontrado: true });
      this.pedidoLat = null;
      this.pedidoLon = null;
    } finally {
      this.isLoadingCep.set(false);
    }
  }

  

  onFotoSelecionada(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    // Validações
    if (!file.type.startsWith('image/')) {
      this.errorMessage.set('Apenas imagens são permitidas (JPG, PNG, WEBP).');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      this.errorMessage.set('Imagem muito grande. Máximo 10 MB.');
      return;
    }

    
    const reader = new FileReader();
    reader.onload = (e) => this.fotoPreview.set(e.target?.result as string);
    reader.readAsDataURL(file);

    this.uploadParaCloudinary(file);
  }

  private async uploadParaCloudinary(file: File) {
    this.isUploadingFoto.set(true);
    this.errorMessage.set(null);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', CLOUDINARY_PRESET);

    try {
      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD}/image/upload`,
        { method: 'POST', body: formData }
      );
      if (!res.ok) throw new Error('Falha no upload');
      const data = await res.json();
      this.fotoUrl.set(data.secure_url);
    } catch {
      this.errorMessage.set('Erro ao enviar a imagem. Tente novamente.');
      this.fotoPreview.set(null);
    } finally {
      this.isUploadingFoto.set(false);
    }
  }

  removerFoto() {
    this.fotoUrl.set(null);
    this.fotoPreview.set(null);
  }

 

  async loadDataForEdit(id: string) {
    this.isLoading.set(true);
    try {
      const data: any = await this.authService.get(`/api/reciclador/pedidos/${id}`);
      this.registroForm.patchValue({
        cep: '',
        endereco: data.endereco || '',
        pontoReferencia: data.descricao || '',
        materiais: {
          vidro:    data.materiais?.vidro    || 0,
          papel:    data.materiais?.papel    || 0,
          plastico: data.materiais?.plastico || 0,
          metal:    data.materiais?.metal    || 0,
        },
      });
      if (data.fotoUrl) {
        this.fotoUrl.set(data.fotoUrl);
        this.fotoPreview.set(data.fotoUrl);
      }
    } catch {
      this.errorMessage.set('Erro ao carregar dados do pedido.');
      this.isEditMode = false;
    } finally {
      this.isLoading.set(false);
    }
  }

  

  async onSubmit() {
    if (!this.userId) return;
    this.registroForm.markAllAsTouched();

    const materiaisValores = this.registroForm.get('materiais')?.value;
    if (Object.values<number>(materiaisValores).reduce((a, b) => a + b, 0) === 0) {
      this.errorMessage.set('Adicione pelo menos um saco de material.');
      return;
    }
    if (this.registroForm.invalid) {
      this.errorMessage.set('Preencha todos os campos obrigatórios.');
      return;
    }

    this.isSaving.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    const formValue = this.registroForm.getRawValue();
    const body = {
      endereco:  formValue.endereco,
      descricao: formValue.pontoReferencia,
      materiais: formValue.materiais,
      fotoUrl:   this.fotoUrl() ?? null,
      
      lat: this.pedidoLat ?? null,
      lon: this.pedidoLon ?? null,
    };

    try {
      if (this.isEditMode && this.editItemId) {
        await this.authService.putText(`/api/reciclador/pedidos/${this.editItemId}`, body);
        this.successMessage.set('Registro atualizado com sucesso!');
      } else {
        await this.authService.post(`/api/reciclador/${this.userId}/pedidos`, body);
        this.successMessage.set('Reciclagem registrada com sucesso!');
      }
      setTimeout(() => this.router.navigate(['/historicoreciclador']), 1500);
    } catch {
      this.errorMessage.set('Erro ao salvar. Tente novamente.');
      this.isSaving.set(false);
    }
  }

  ngOnDestroy() { clearTimeout(this.cepDebounceTimeout); }
}
