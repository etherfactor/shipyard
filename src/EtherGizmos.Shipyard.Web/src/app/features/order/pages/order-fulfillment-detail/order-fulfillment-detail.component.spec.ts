import { ComponentFixture, TestBed } from '@angular/core/testing';

import { OrderFulfillmentDetailComponent } from './order-fulfillment-detail.component';

describe('OrderFulfillmentDetailComponent', () => {
  let component: OrderFulfillmentDetailComponent;
  let fixture: ComponentFixture<OrderFulfillmentDetailComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OrderFulfillmentDetailComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(OrderFulfillmentDetailComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
