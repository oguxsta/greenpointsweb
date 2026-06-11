import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Telacoletor } from './telacoletor';

describe('Telacoletor', () => {
  let component: Telacoletor;
  let fixture: ComponentFixture<Telacoletor>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Telacoletor]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Telacoletor);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
