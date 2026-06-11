import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TelaReciclador } from './tela-reciclador';

describe('TelaReciclador', () => {
  let component: TelaReciclador;
  let fixture: ComponentFixture<TelaReciclador>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TelaReciclador]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TelaReciclador);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
