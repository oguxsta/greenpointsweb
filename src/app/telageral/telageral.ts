import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../auth.service/auth.service';

@Component({
  selector: 'app-telageral',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './telageral.html',
  styleUrls: ['./telageral.css'],
})
export class Telageral {
  private authService = inject(AuthService);
  private router = inject(Router);

  constructor() {}

  handleGetStartedClick() {
    const isLogged = this.authService.currentUser();

    if (isLogged) {
      this.router.navigate(['/perfil']);
    } else {
      this.router.navigate(['/cadastro']);
    }
  }
}
