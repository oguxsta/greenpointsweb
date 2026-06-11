import { Injectable } from '@angular/core';
import { HttpClient, HttpParams, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from '../auth.service/auth.service';

@Injectable({
  providedIn: 'root'
})
export class ColetaService {
  private apiUrl = 'http://localhost:8080/api/coletor'; 

  
  constructor(private http: HttpClient, private authService: AuthService) {}

  validarCodigoColeta(codigo: string): Observable<string> {
    const params = new HttpParams().set('codigo', codigo);

    
    const token = this.authService.getToken(); 

    
  console.log("=== DEBUG TOKEN NO FRONT ===", token);

    const headers = new HttpHeaders({
      'Authorization': token ? `Bearer ${token}` : ''
    });

    return this.http.put(`${this.apiUrl}/pedidos/validar-codigo`, null, {
      params,
      headers,
      responseType: 'text'
    });
  }
}

