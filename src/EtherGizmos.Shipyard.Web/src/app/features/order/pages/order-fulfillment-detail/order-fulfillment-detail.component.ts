import { Component, computed, DestroyRef, effect, inject, signal } from "@angular/core";
import { FormBuilder, ReactiveFormsModule } from "@angular/forms";
import { ActivatedRoute, Router, RouterModule } from "@angular/router";
import { EntityResponse, EntitySingle } from "@ethergizmos/odata-fluent-client";
import { NgSelectModule } from "@ng-select/ng-select";
import { DetailBoxComponent } from "../../../../shared/components/detail-box/detail-box.component";
import { DetailHeaderComponent } from "../../../../shared/components/detail-header/detail-header.component";
import { InputLuxonDateComponent } from "../../../../shared/components/input-luxon-date/input-luxon-date.component";
import { InputLuxonDatetimeComponent } from "../../../../shared/components/input-luxon-datetime/input-luxon-datetime.component";
import { ReadonlyFormDirective } from "../../../../shared/directives/readonly-form/readonly-form.directive";
import { NavbarActionService } from "../../../../shared/services/navbar-action/navbar-action.service";
import { Bound } from "../../../../shared/utilities/bound/bound.util";
import { getDirtyFormValues, TypedFormGroup } from "../../../../shared/utilities/form/form.util";
import { NavbarAction } from "../../../app/components/navbar-action/navbar-action.component";
import { Order } from "../../models/order";
import { OrderFulfillment, OrderFulfillmentF, orderFulfillmentForm } from "../../models/order-fulfillment";
import { OrderFulfillmentItem, OrderFulfillmentItemF, orderFulfillmentItemForm } from "../../models/order-fulfillment-item";
import { OrderFulfillmentStatusType } from "../../models/order-fulfillment-status-type";
import { OrderFulfillmentItemService } from "../../services/order-fulfillment-item/order-fulfillment-item.service";
import { OrderFulfillmentService } from "../../services/order-fulfillment/order-fulfillment.service";
import { OrderService } from "../../services/order/order.service";
import { getDistribution } from "../order-detail-overview/order-detail-overview.component";

@Component({
  selector: "app-order-fulfillment-detail",
  imports: [
    DetailBoxComponent,
    DetailHeaderComponent,
    InputLuxonDateComponent,
    InputLuxonDatetimeComponent,
    NgSelectModule,
    ReactiveFormsModule,
    ReadonlyFormDirective,
    RouterModule,
  ],
  templateUrl: "./order-fulfillment-detail.component.html",
  styleUrl: "./order-fulfillment-detail.component.scss",
})
export class OrderFulfillmentDetailComponent {
  private readonly $order = inject(OrderService);
  private readonly $orderFulfillment = inject(OrderFulfillmentService);
  private readonly $orderFulfillmentItem = inject(OrderFulfillmentItemService);
  private readonly $destroy = inject(DestroyRef);
  private readonly $form = inject(FormBuilder);
  private readonly $navbarAction = inject(NavbarActionService);
  private readonly $route = inject(ActivatedRoute);
  private readonly $router = inject(Router);

  readonly id$$ = signal<number | undefined>(undefined);
  readonly fulfillment$$ = signal<OrderFulfillment | undefined>(undefined);
  readonly form$$ = signal<TypedFormGroup<OrderFulfillmentF> | undefined>(undefined);

  readonly order$$ = signal<Order | undefined>(undefined);
  private readonly distribution$$ = computed(() => {
    const order = this.order$$();
    if (!order)
      return {};

    return getDistribution(order);
  });

  itemForms: TypedFormGroup<OrderFulfillmentItemF>[] = [];

  readonly isLoading$$ = computed(() => this.isLoadingStack$$() > 0);
  private readonly isLoadingStack$$ = signal(0);

  readonly isEditing$$ = computed(() => true);

  readonly actions$$ = computed(() => {
    const actions: NavbarAction[] = [];
    const record = this.fulfillment$$();

    if (!this.isLoading$$()) {
      actions.push({
        icon: "bi-save",
        label: "Save",
        callback: this.onSave,
      });
      actions.push({
        icon: "bi-x-square",
        label: "Cancel",
        callback: this.onCancel,
      });
    }

    return actions;
  });

  constructor() {
    effect(() => this.$navbarAction.setActions(this.actions$$()));
  }

  async ngOnInit() {
    const orderId = parseInt(this.$route.snapshot.paramMap.get("orderId")!);
    const orderFulfillmentId = this.$route.snapshot.paramMap.get("orderFulfillmentId");

    this.isLoadingStack$$.set(this.isLoadingStack$$() + 1);
    try {
      const order = await this.$order.get(orderId)
        .expand("orderItems")
        .expand("orderFulfillments", e => e
          .expand("orderFulfillmentItems")
        )
        .execute()
        .data;
      this.order$$.set(order);
    } finally {
      this.isLoadingStack$$.set(this.isLoadingStack$$() - 1);
    }

    if (orderFulfillmentId) {
      const id = parseInt(orderFulfillmentId);
      this.id$$.set(id);

      this.load();
    } else {
      this.fulfillment$$.set({
        orderId: orderId,
        orderFulfillmentStatusType: OrderFulfillmentStatusType.Pending,
      } as OrderFulfillment);
      this.form$$.set(orderFulfillmentForm(this.$form, this.$destroy, {} as OrderFulfillment));

      this.init();
    }
  }

  private async load(single?: EntitySingle<OrderFulfillment>) {
    const id = this.id$$();
    if (!id)
      return;

    this.isLoadingStack$$.set(this.isLoadingStack$$() + 1);

    single ??= this.$orderFulfillment
      .get(id);

    try {
      const exec = single
        .expand("orderFulfillmentItems")
        .expand("receivedByUser")
        .expand("resolvedByUser")
        .execute();
      const data = await exec.data;

      this.fulfillment$$.set(data);

      this.init();
    } finally {
      this.isLoadingStack$$.set(this.isLoadingStack$$() - 1);
    }
  }

  private init() {
    const record = this.fulfillment$$();
    const order = this.order$$();
    this.form$$.set(orderFulfillmentForm(this.$form, this.$destroy, record));
    this.itemForms = (order?.orderItems ?? []).map(item => {
      let thisItem = record?.orderFulfillmentItems?.find(oitem => oitem.orderItemId === item.id);
      if (!thisItem) {
        thisItem = {
          orderFulfillmentId: record?.id ?? 0,
          orderItemId: item.id,
          expectedQuantity: 0,
        } as OrderFulfillmentItem;
      }
      return orderFulfillmentItemForm(this.$form, thisItem);
    }) ?? [];
  }

  protected getDescriptionFor(orderItemId?: number) {
    const order = this.order$$();
    return order?.orderItems?.find(item => item.id === orderItemId)?.description
      ?? "Unknown";
  }

  protected getTotalQuantityFor(orderItemId?: number) {
    if (!orderItemId)
      return 0;

    const dist = this.distribution$$();
    const itemDist = dist[orderItemId];
    return itemDist?.total ?? 0;
  }

  protected getAssignedQuantityFor(orderItemId?: number) {
    if (!orderItemId)
      return 0;

    const dist = this.distribution$$();
    const itemDist = dist[orderItemId];

    const recordTotal = this.fulfillment$$()?.orderFulfillmentItems?.find(item => item.orderItemId === orderItemId)?.expectedQuantity ?? 0;
    return itemDist
      ? (itemDist.total - itemDist.unallocated - recordTotal)
      : 0;
  }

  protected getRemainingQuantityFor(orderItemId?: number) {
    if (!orderItemId)
      return 0;

    const dist = this.distribution$$();
    const itemDist = dist[orderItemId];

    const recordTotal = this.fulfillment$$()?.orderFulfillmentItems?.find(item => item.orderItemId === orderItemId)?.expectedQuantity ?? 0;
    return (itemDist?.unallocated ?? 0) + recordTotal;
  }

  protected addAllRemaining() {
    for (const itemForm of this.itemForms) {
      const quantity = this.getRemainingQuantityFor(itemForm.value.orderItemId);

      itemForm.controls.expectedQuantity.setValue(quantity);
      itemForm.controls.expectedQuantity.markAsDirty();
      itemForm.controls.expectedQuantity.updateValueAndValidity();
    }
  }

  @Bound onDelete() {

  }

  @Bound async onSave() {
    const id = this.id$$();
    const record = this.fulfillment$$();
    const form = this.form$$();

    if (!form || (id && !record))
      return;

    if (form.invalid) {
      form.markAllAsTouched();
      return;
    }

    if (this.itemForms.some(form => form.invalid)) {
      for (const form of this.itemForms) {
        form.markAllAsTouched();
      }
      return;
    }

    this.isLoadingStack$$.set(this.isLoadingStack$$() + 1);
    try {
      const data = getDirtyFormValues(form);
      data.orderId = form.value.orderId;
      if (id) {
        const single = this.$orderFulfillment.update(record!.id, data);
        await this.saveItems(record!.id);
        await this.load(single);
        this.onCancel();
      } else {
        const create = this.$orderFulfillment.create(data).execute();
        const created = await create.data;
        await this.saveItems(created.id);
        this.id$$.set(created.id);
        this.$router.navigate(["/orders", form.value.orderId]);
      }
    } finally {
      this.isLoadingStack$$.set(this.isLoadingStack$$() - 1);
    }
  }

  async saveItems(orderFulfillmentId: number) {
    for (const itemForm of this.itemForms) {
      const id = itemForm.value.id;
      const item = getDirtyFormValues(itemForm);
      item.orderFulfillmentId = orderFulfillmentId;
      item.orderItemId = itemForm.controls.orderItemId.value;
      let response: EntityResponse<OrderFulfillmentItem>;
      if (id) {
        response = this.$orderFulfillmentItem.update(id, item).execute();
      } else {
        response = this.$orderFulfillmentItem.create(item).execute();
      }

      await response.result;
    }
  }

  @Bound onCancel() {
    const form = this.form$$();
    const orderId = form?.value.orderId;
    if (orderId) {
      this.$router.navigate(["/orders", orderId]);
    } else {
      this.$router.navigate(["/orders"]);
    }
  }

  OrderFulfillmentStatusType = OrderFulfillmentStatusType;
}
