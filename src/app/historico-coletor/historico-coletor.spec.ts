import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HistoricoColetor } from './historico-coletor';

describe('HistoricoColetor', () => {
  let component: HistoricoColetor;
  let fixture: ComponentFixture<HistoricoColetor>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HistoricoColetor]
    })
    .compileComponents();

    fixture = TestBed.createComponent(HistoricoColetor);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
