import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ValidarColeta } from './validar-coleta';

describe('ValidarColeta', () => {
  let component: ValidarColeta;
  let fixture: ComponentFixture<ValidarColeta>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ValidarColeta]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ValidarColeta);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
