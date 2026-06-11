import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PedidosColetor } from './pedidos-coletor';

describe('PedidosColetor', () => {
  let component: PedidosColetor;
  let fixture: ComponentFixture<PedidosColetor>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PedidosColetor]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PedidosColetor);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
