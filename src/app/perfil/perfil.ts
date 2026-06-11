import { Component, OnInit, OnDestroy, inject, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../auth.service/auth.service';

@Component({
  selector: 'app-perfil',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './perfil.html',
  styleUrls: ['./perfil.css'],
})
export class Perfil implements OnInit, OnDestroy {
  private authService = inject(AuthService);
  private router = inject(Router);

  userEmail = signal<string | null>(null);
  userName = signal<string | null>(null);
  
  
  currentUserType = signal<'COLETOR' | 'RECICLADOR' | 'ADMIN' | 'EMPRESA' | null>(null);
  
  isLoading = signal(true);
  isSwitching = signal(false);
  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);

  constructor() {
    effect(() => {
      const ready = this.authService.authReady();
      this.isLoading.set(!ready);
      if (ready) {
        const user = this.authService.currentUser();
        const userType = this.authService.currentUserType();
        if (user) {
          this.userEmail.set(user.email);
          this.userName.set(user.nome);
          this.currentUserType.set(userType);
          this.errorMessage.set(null);
        } else {
          this.userEmail.set(null);
          this.userName.set(null);
          this.currentUserType.set(null);
          this.router.navigate(['/login']);
        }
      }
    });
  }

  ngOnInit() {}

  async switchUserType() {
    const currentType = this.currentUserType();
    
    
    if (!currentType || currentType === 'ADMIN' || currentType === 'EMPRESA') return;
    
    const newType = currentType === 'COLETOR' ? 'RECICLADOR' : 'COLETOR';
    this.isSwitching.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);
    try {
      await this.authService.switchUserType(newType);
      this.successMessage.set(`Modo alterado para ${newType} com sucesso!`);
      setTimeout(() => {
        if (newType === 'RECICLADOR') this.router.navigate(['/telareciclador']);
        else this.router.navigate(['/telacoletor']);
      }, 1500);
    } catch {
      this.errorMessage.set('Não foi possível alterar o modo. Tente novamente.');
      this.isSwitching.set(false);
    }
  }

  logout() {
    this.authService.logout();
  }

  ngOnDestroy() {}
}