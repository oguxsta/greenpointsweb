import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ColetaService } from './coleta-service';

describe('ColetaService', () => {
  let component: ColetaService;
  let fixture: ComponentFixture<ColetaService>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ColetaService]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ColetaService);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
