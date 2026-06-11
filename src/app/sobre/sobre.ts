import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-sobre',
  imports: [RouterLink, CommonModule],
  templateUrl: './sobre.html',
  styleUrl: './sobre.css',
})
export class Sobre {}
