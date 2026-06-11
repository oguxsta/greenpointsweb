import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RegistrarReciclagem } from './registrar-reciclagem';

describe('RegistrarReciclagem', () => {
  let component: RegistrarReciclagem;
  let fixture: ComponentFixture<RegistrarReciclagem>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RegistrarReciclagem]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RegistrarReciclagem);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
