import { Routes } from '@angular/router';
import { Telageral } from './telageral/telageral';
import { Sobre } from './sobre/sobre';
import { Comofunciona } from './comofunciona/comofunciona';
import { Cadastro } from './cadastro/cadastro';
import { Login } from './login/login';
import { EsqueceuSenha } from './esqueceu-senha/esqueceu-senha';
import { TelaReciclador } from './tela-reciclador/tela-reciclador';
import { RegistrarReciclagem } from './registrar-reciclagem/registrar-reciclagem';
import { Telacoletor } from './telacoletor/telacoletor';
import { Premios } from './premios/premios';
import { HistoricoReciclador } from './historicoreciclador/historicoreciclador';
import { PedidosColetor } from './pedidos-coletor/pedidos-coletor';
import { HistoricoColetor } from './historico-coletor/historico-coletor';
import { MeuVeiculo } from './meu-veiculo/meu-veiculo';
import { Descarte } from './descarte/descarte';
import { Perfil } from './perfil/perfil';
import { Resgate } from './resgate/resgate';
import { AdminPainel } from './admin-painel/admin-painel';
import { ValidarColeta } from './validar-coleta/validar-coleta';
import { Notificacoes } from './notificacoes/notificacoes';

import { authGuard } from './auth.service/auth.guard';
import { roleGuard } from './auth.service/role.guard';
import { publicGuard } from './auth.service/public.guard';

export const routes: Routes = [
  { path: 'telageral',    component: Telageral },
  { path: 'sobre',        component: Sobre },
  { path: 'comofunciona', component: Comofunciona },
  { path: 'esqueceu-senha', component: EsqueceuSenha },

  { path: 'cadastro', component: Cadastro, canActivate: [publicGuard] },
  { path: 'login',    component: Login,    canActivate: [publicGuard] },

  {
    path: 'perfil',
    component: Perfil,
    canActivate: [authGuard],
  },

  // ── EMPRESA ─────────────────────────────────────────────────────────────────
  {
    path: 'validar-coleta',
    component: ValidarColeta,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['EMPRESA', 'ADMIN'] },
  },

  // ── NOTIFICAÇÕES ─────────────────────────────────────────────────────────────
  {
    path: 'notificacoes',
    component: Notificacoes,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['RECICLADOR', 'COLETOR', 'ADMIN'] },
  },

  // ── RECICLADOR ───────────────────────────────────────────────────────────────
  {
    path: 'telareciclador',
    component: TelaReciclador,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['RECICLADOR', 'ADMIN'] },
  },
  {
    path: 'registrarreciclagem/:id',
    component: RegistrarReciclagem,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['RECICLADOR', 'ADMIN'] },
  },
  {
    path: 'registrarreciclagem',
    component: RegistrarReciclagem,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['RECICLADOR', 'ADMIN'] },
  },
  {
    path: 'historicoreciclador',
    component: HistoricoReciclador,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['RECICLADOR', 'ADMIN'] },
  },

  // ── COLETOR ──────────────────────────────────────────────────────────────────
  {
    path: 'telacoletor',
    component: Telacoletor,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['COLETOR', 'ADMIN'] },
  },
  {
    path: 'pedidos-coletor',
    component: PedidosColetor,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['COLETOR', 'ADMIN'] },
  },
  {
    path: 'meu-veiculo',
    component: MeuVeiculo,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['COLETOR', 'ADMIN'] },
  },
  {
    path: 'historico-coletor',
    component: HistoricoColetor,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['COLETOR', 'ADMIN'] },
  },
  {
    path: 'resgate',
    component: Resgate,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['COLETOR', 'ADMIN'] },
  },
  {
    path: 'descarte',
    component: Descarte,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['COLETOR', 'ADMIN'] },
  },

  // ── COMPARTILHADO ────────────────────────────────────────────────────────────
  {
    path: 'premios',
    component: Premios,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['RECICLADOR', 'COLETOR', 'ADMIN'] },
  },

  // ── ADMIN ────────────────────────────────────────────────────────────────────
  {
    path: 'admin-painel',
    component: AdminPainel,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN'] },
  },

  { path: '',   redirectTo: 'telageral', pathMatch: 'full' },
  { path: '**', redirectTo: 'telageral' },
];
