import { Injectable, signal, WritableSignal } from '@angular/core';
import { Router } from '@angular/router';

export interface SessionUser {
  id: string;
  nome: string;
  email: string;
  perfil: string;
  saldoPontos: number;
  veiculoValidado: boolean;
  token: string;
}

const API_BASE = 'http://localhost:8080';


const SESSION_KEY = 'gp_session';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  currentUser: WritableSignal<SessionUser | null> = signal(null);
  currentUserType: WritableSignal<'COLETOR' | 'RECICLADOR' | 'ADMIN' | 'EMPRESA' | null> = signal(null);
  pontosReciclador = signal(0);
  pontosColetor = signal(0);
  authReady = signal(false);

  constructor(private router: Router) {
    this.restoreSession();
  }

  private restoreSession() {
    try {
     
      const raw = sessionStorage.getItem(SESSION_KEY);
      if (raw) {
        const session: SessionUser = JSON.parse(raw);
        this.applySession(session);
      }
    } catch {
      sessionStorage.removeItem(SESSION_KEY);
    } finally {
      this.authReady.set(true);
    }
  }

  private applySession(session: SessionUser) {
    this.currentUser.set(session);
    const perfil = session.perfil?.toUpperCase();
    if (perfil === 'COLETOR' || perfil === 'RECICLADOR' || perfil === 'ADMIN' || perfil === 'EMPRESA') {
      this.currentUserType.set(perfil as 'COLETOR' | 'RECICLADOR' | 'ADMIN' | 'EMPRESA');
    } else {
      this.currentUserType.set(null);
    }
    if (perfil === 'RECICLADOR') {
      this.pontosReciclador.set(session.saldoPontos ?? 0);
    } else if (perfil === 'COLETOR') {
      this.pontosColetor.set(session.saldoPontos ?? 0);
    }
  }

  getToken(): string | null {
    try {
      
      const raw = sessionStorage.getItem(SESSION_KEY);
      if (raw) {
        const session: SessionUser = JSON.parse(raw);
        return session.token ?? null;
      }
    } catch {}
    return null;
  }

  private getHeaders(): Record<string, string> {
    const token = this.getToken();
    if (token) {
      return {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      };
    }
    return { 'Content-Type': 'application/json' };
  }

  async login(email: string, senha: string): Promise<SessionUser> {
    const res = await fetch(`${API_BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, senha }),
    });
    if (!res.ok) {
      const msg = await res.text();
      throw { code: res.status, message: msg };
    }
    const data: SessionUser = await res.json();
    
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(data));
    this.applySession(data);
    return data;
  }

 
  async register(
    nome: string,
    email: string,
    senha: string,
    perfil: 'COLETOR' | 'RECICLADOR' | 'EMPRESA'
  ): Promise<void> {
    const res = await fetch(`${API_BASE}/api/auth/cadastro`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nome, email, senha, perfil }),
    });
    if (!res.ok) {
      const msg = await res.text();
      throw { code: res.status, message: msg };
    }
  }

  async switchUserType(novoPerfil: 'COLETOR' | 'RECICLADOR'): Promise<void> {
    const user = this.currentUser();
    if (!user) throw new Error('Não logado.');
    const res = await fetch(`${API_BASE}/api/auth/usuarios/${user.id}/alternar-perfil`, {
      method: 'PUT',
      headers: this.getHeaders(),
      body: JSON.stringify({ novoPerfil }),
    });
    if (!res.ok) throw new Error(await res.text());
    const data: SessionUser = await res.json();
    
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(data));
    this.applySession(data);
  }

  async solicitarRecuperacaoSenha(email: string): Promise<void> {
    const res = await fetch(`${API_BASE}/api/auth/esqueceu-senha`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    if (!res.ok) throw new Error(await res.text());
  }

  async redefinirSenha(email: string, token: string, novaSenha: string): Promise<void> {
    const res = await fetch(`${API_BASE}/api/auth/redefinir-senha`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, token, novaSenha }),
    });
    if (!res.ok) throw new Error(await res.text());
  }

  logout(): void {
    
    sessionStorage.removeItem(SESSION_KEY);
    this.currentUser.set(null);
    this.currentUserType.set(null);
    this.pontosReciclador.set(0);
    this.pontosColetor.set(0);
    this.router.navigate(['/login']);
  }

  async refreshSaldo(): Promise<void> {
    const user = this.currentUser();
    if (!user) return;
    try {
      const data: any = await this.get(`/api/auth/usuarios/${user.id}/painel-info`);
      const atualizado: SessionUser = {
        ...user,
        perfil: data.perfil ?? user.perfil,
        saldoPontos: data.saldoPontos ?? user.saldoPontos,
        veiculoValidado: data.veiculoValidado ?? user.veiculoValidado,
      };
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(atualizado));
      this.applySession(atualizado);
    } catch {
      
    }
  }

  private isTokenAusenteOuExpirado(): boolean {
    const token = this.getToken();
    if (!token) return true;
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      if (!payload?.exp) return false;
      return payload.exp * 1000 <= Date.now();
    } catch {
      return true;
    }
  }

  private async failIfNotOk(res: Response): Promise<never> {
    if (res.status === 401 || (res.status === 403 && this.isTokenAusenteOuExpirado())) {
      this.logout();
    }
    const body = await res.text().catch(() => '');
    throw new Error(`${res.status}: ${body}`);
  }

  async get<T>(path: string): Promise<T> {
    const res = await fetch(`${API_BASE}${path}`, { method: 'GET', headers: this.getHeaders() });
    if (!res.ok) await this.failIfNotOk(res);
    return res.json();
  }

  async post<T>(path: string, body: unknown): Promise<T> {
    const res = await fetch(`${API_BASE}${path}`, {
      method: 'POST', headers: this.getHeaders(), body: JSON.stringify(body),
    });
    if (!res.ok) await this.failIfNotOk(res);
    return res.json();
  }

  async postText(path: string, body: unknown): Promise<string> {
    const res = await fetch(`${API_BASE}${path}`, {
      method: 'POST', headers: this.getHeaders(), body: JSON.stringify(body),
    });
    if (!res.ok) await this.failIfNotOk(res);
    return res.text();
  }

  async put<T>(path: string, body: unknown): Promise<T> {
    const res = await fetch(`${API_BASE}${path}`, {
      method: 'PUT', headers: this.getHeaders(), body: JSON.stringify(body),
    });
    if (!res.ok) await this.failIfNotOk(res);
    return res.json();
  }

  async putText(path: string, body: unknown): Promise<string> {
    const res = await fetch(`${API_BASE}${path}`, {
      method: 'PUT', headers: this.getHeaders(), body: JSON.stringify(body),
    });
    if (!res.ok) await this.failIfNotOk(res);
    return res.text();
  }

  async delete(path: string): Promise<void> {
    const res = await fetch(`${API_BASE}${path}`, { method: 'DELETE', headers: this.getHeaders() });
    if (!res.ok) await this.failIfNotOk(res);
  }
}
