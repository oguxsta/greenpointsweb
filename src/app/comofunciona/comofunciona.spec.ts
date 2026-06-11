import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Comofunciona } from './comofunciona';

describe('Comofunciona', () => {
  let component: Comofunciona;
  let fixture: ComponentFixture<Comofunciona>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Comofunciona]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Comofunciona);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
