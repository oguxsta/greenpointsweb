import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Historicoreciclador } from './historicoreciclador';

describe('Historicoreciclador', () => {
  let component: Historicoreciclador;
  let fixture: ComponentFixture<Historicoreciclador>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Historicoreciclador]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Historicoreciclador);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
