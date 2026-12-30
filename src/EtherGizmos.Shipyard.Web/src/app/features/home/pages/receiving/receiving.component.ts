import { Component, computed, inject, OnInit, signal } from "@angular/core";
import { EntityAccessor } from "@ethergizmos/odata-fluent-client/dist/src/core/entity/expand/entity-accessor";
import { DetailBoxComponent } from "../../../../shared/components/detail-box/detail-box.component";
import { DetailHeaderComponent } from "../../../../shared/components/detail-header/detail-header.component";
import { o } from "../../../../shared/utilities/odata/odata.util";
import { Order } from "../../../order/models/order";
import { OrderFulfillment } from "../../../order/models/order-fulfillment";
import { FulfillmentDistribution, getDistribution } from "../../../order/pages/order-detail-overview/order-detail-overview.component";
import { OrderService } from "../../../order/services/order/order.service";
import { Package } from "../../../package/models/package";
import { PackageService } from "../../../package/services/package/package.service";

@Component({
  selector: "app-receiving",
  imports: [
    DetailBoxComponent,
    DetailHeaderComponent,
  ],
  templateUrl: "./receiving.component.html",
  styleUrl: "./receiving.component.scss",
})
export class ReceivingComponent implements OnInit {
  private readonly $order = inject(OrderService);
  private readonly $package = inject(PackageService);

  records: ReceivingRecord[] = [];
  selectedRecord?: ReceivingRecord;

  private readonly isLoadingStack$$ = signal(0);
  readonly isLoading$$ = computed(() => this.isLoadingStack$$() > 0);

  ngOnInit(): void {
    this.load();
  }

  private async load() {
    this.isLoadingStack$$.set(this.isLoadingStack$$() + 1);
    try {
      const ordersPromise = this.$order.search()
        .filter(e =>
          e.any("orderFulfillments" as any, (i: EntityAccessor<OrderFulfillment>) =>
            o.eq(
              i.prop("resolvedAt"),
              o.null(),
            ),
          ),
        )
        .expand("orderItems")
        .expand("orderFulfillments", e => e
          .expand("orderFulfillmentItems")
        )
        .execute()
        .data;

      const packagesPromise = this.$package.search()
        .filter(e =>
          o.eq(
            e.prop("resolvedAt"),
            o.null(),
          ),
        )
        .expand("carrier")
        .execute()
        .data;

      this.records = [
        ...await ordersPromise,
        ...await packagesPromise,
      ];

      this.selectedRecord = this.records[0];
    } finally {
      this.isLoadingStack$$.set(this.isLoadingStack$$() - 1);
    }
  }

  protected getLabelFor(record: ReceivingRecord) {
    if (isOrder(record)) {
      return `${record.source ?? "Order"} #${record.orderNumber ?? record.id}`;
    } else if (isPackage(record)) {
      return `${record.carrier?.name} #${record.trackingNumber}`;
    } else {
      return `${record.sender ?? "Unknown"}`;
    }
  }

  protected getDistributionFor(order: Order) {
    const distMap = getDistribution(order);
    const dist = Object.values(distMap).reduce((agg, next) => {
      agg.missing ??= 0;
      agg.missing += next.missing;

      agg.pending ??= 0;
      agg.pending += next.pending;

      agg.received ??= 0;
      agg.received += next.received;

      agg.shipped ??= 0;
      agg.shipped += next.shipped;

      agg.unallocated ??= 0;
      agg.unallocated += next.unallocated;

      agg.total ??= 0;
      agg.total += next.total;

      return agg;
    }, {} as FulfillmentDistribution);

    dist.missingPercentage = dist.missing / dist.total;
    dist.pendingPercentage = dist.pending / dist.total;
    dist.receivedPercentage = dist.received / dist.total;
    dist.shippedPercentage = dist.shipped / dist.total;
    dist.unallocatedPercentage = dist.unallocated / dist.total;

    return dist;
  }

  protected getDistributionLabelFor(order: Order) {
    const dist = this.getDistributionFor(order) ?? {
      unallocated: 0,
      unallocatedPercentage: 1,
      pending: 0,
      pendingPercentage: 0,
      shipped: 0,
      shippedPercentage: 0,
      received: 0,
      receivedPercentage: 0,
      missing: 0,
      missingPercentage: 0,
      total: 0,
    };

    const fragments: string[] = [];
    if (dist.missing > 0) {
      fragments.push(`${dist.missing} missing`);
    }

    if (dist.received > 0) {
      fragments.push(`${dist.received} received`);
    }

    if (dist.shipped > 0) {
      fragments.push(`${dist.shipped} shipped`);
    }

    if (dist.pending > 0) {
      fragments.push(`${dist.pending} pending`);
    }

    if (dist.unallocated > 0) {
      fragments.push(`${dist.unallocated} unassigned`);
    }

    if (fragments.length === 0) {
      return "no items";
    }

    return fragments.join(" · ");
  }

  isOrder = isOrder;
  isPackage = isPackage;
}

type ReceivingRecord = Order | OrderFulfillment | Package;

function isOrder(record: ReceivingRecord): record is Order {
  return "orderNumber" in record;
}

function isPackage(record: ReceivingRecord): record is Package {
  return "trackingNumber" in record;
}
