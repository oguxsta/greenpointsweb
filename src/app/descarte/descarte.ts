import { Component, OnInit, OnDestroy, inject, signal, computed, WritableSignal, Signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../auth.service/auth.service';

interface Empresa {
  id: string;
  nome: string;
  
  logoUrl?: string;
  
  endereco?: string;
  cidade?: string;
  enderecoCompleto?: string;
  cep: string;

  materiais?: { [key: string]: number } | string[];
}

@Component({
  selector: 'app-descarte',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './descarte.html',
  styleUrls: ['./descarte.css'],
})
export class Descarte implements OnInit, OnDestroy {
  private authService = inject(AuthService);

  allEmpresas: WritableSignal<Empresa[]> = signal([]);
  searchTerm: WritableSignal<string> = signal('');
  isLoading = signal(true);
  errorMessage = signal<string | null>(null);

  filteredEmpresas: Signal<Empresa[]> = computed(() => {
    const term = this.searchTerm().toLowerCase().trim();
    const all = this.allEmpresas();
    if (!term) return all;
    return all.filter(e =>
      e.nome.toLowerCase().includes(term) ||
      e.cep.includes(term) ||
      (e.cidade ?? '').toLowerCase().includes(term) ||
      (e.endereco ?? '').toLowerCase().includes(term)
    );
  });

  constructor() {}

  async ngOnInit() {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    try {
      const data = await this.authService.get<any[]>('/api/coletor/locais-descarte');

      const normalizado: Empresa[] = data.map(e => {
        const partes = (e.enderecoCompleto ?? '').split(',');
        return {
          ...e,
          endereco: e.enderecoCompleto ?? '',
          cidade: partes.length > 1 ? partes[partes.length - 1].trim() : '',
          
          logoUrl: e.imagemUrl ?? e.logoUrl ?? '',
          
          materiais: e.materiais ? Object.keys(e.materiais) : [],
        };
      });
      this.allEmpresas.set(normalizado.sort((a, b) => a.nome.localeCompare(b.nome)));
    } catch {
      this.errorMessage.set('Erro ao carregar os pontos de descarte.');
    } finally {
      this.isLoading.set(false);
    }
  }

  onSearchTermChange(event: Event) {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  
  getMateriaisArray(materiais: any): string[] {
    if (!materiais) return [];
    if (Array.isArray(materiais)) return materiais;
    return Object.keys(materiais);
  }

  ngOnDestroy() {}
}
