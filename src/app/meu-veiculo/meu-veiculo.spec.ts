import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MeuVeiculo } from './meu-veiculo';

describe('MeuVeiculo', () => {
  let component: MeuVeiculo;
  let fixture: ComponentFixture<MeuVeiculo>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MeuVeiculo]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MeuVeiculo);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
