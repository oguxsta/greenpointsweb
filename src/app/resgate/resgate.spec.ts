import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Resgate } from './resgate';

describe('Resgate', () => {
  let component: Resgate;
  let fixture: ComponentFixture<Resgate>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Resgate]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Resgate);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
