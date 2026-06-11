import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Telageral } from './telageral';

describe('Telageral', () => {
  let component: Telageral;
  let fixture: ComponentFixture<Telageral>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Telageral]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Telageral);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
