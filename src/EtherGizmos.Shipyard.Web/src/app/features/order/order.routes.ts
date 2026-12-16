import { ExtendedRoute } from "../../app.routes";
import { authorizationGuard } from "../../shared/guards/authorization/authorization.guard";
import { PermissionId } from "../security/models/permission-id";
import { SecurableType } from "../security/models/securable-type";

export const ORDER_ROUTES: ExtendedRoute[] = [
  {
    path: "",
    pathMatch: "full",
    loadComponent: () => import("./pages/order-list/order-list.component").then(m => m.OrderListComponent),
    title: "Shipyard | Order List",
    canActivate: [
      authorizationGuard(SecurableType.Order, PermissionId.Read),
    ],
    data: {
      breadcrumb: {
        label: "Order List",
        link: "/orders",
      },
      parentBreadcrumbs: [],
    },
  },
  {
    path: "new",
    pathMatch: "full",
    loadComponent: () => import("./pages/order-detail/order-detail.component").then(m => m.OrderDetailComponent),
    title: "Shipyard | New Order",
    canActivate: [
      authorizationGuard(SecurableType.Order, PermissionId.Read),
      authorizationGuard(SecurableType.Order, PermissionId.Write),
    ],
    data: {
      breadcrumb: {
        label: "New Order",
        link: "/orders/new",
      },
      parentBreadcrumbs: [
        {
          label: "Order List",
          link: "/orders",
        },
      ],
    }
  },
  {
    path: ":orderId/edit",
    pathMatch: "full",
    loadComponent: () => import("./pages/order-detail/order-detail.component").then(m => m.OrderDetailComponent),
    title: "Shipyard | Order #:orderId",
    canActivate: [
      authorizationGuard(SecurableType.Order, PermissionId.Read),
    ],
    data: {
      breadcrumb: {
        label: "Order #{orderId}",
        link: "/orders/{orderId}/edit",
      },
      parentBreadcrumbs: [
        {
          label: "Order List",
          link: "/orders",
        },
      ],
    },
  },
  {
    path: ":orderId",
    pathMatch: "full",
    loadComponent: () => import("./pages/order-detail-overview/order-detail-overview.component").then(m => m.OrderDetailOverviewComponent),
    title: "Shipyard | Order #:orderId",
    canActivate: [
      authorizationGuard(SecurableType.Order, PermissionId.Read),
    ],
    data: {
      breadcrumb: {
        label: "Order #{orderId}",
        link: "/orders/{orderId}",
      },
      parentBreadcrumbs: [
        {
          label: "Order List",
          link: "/orders",
        },
      ],
    },
  },
  {
    path: ":orderId/fulfillments/new",
    pathMatch: "full",
    loadComponent: () => import("./pages/order-fulfillment-detail/order-fulfillment-detail.component").then(m => m.OrderFulfillmentDetailComponent),
    title: "Shipyard | Order #:orderId Fulfillments",
    canActivate: [
      authorizationGuard(SecurableType.Order, PermissionId.Read),
    ],
    data: {
      breadcrumb: {
        label: "New Fulfillment",
        link: "/orders/{orderId}/fulfillments/new"
      },
      parentBreadcrumbs: [
        {
          label: "Order List",
          link: "/orders",
        },
        {
          label: "Order #{orderId}",
          link: "/orders/{orderId}",
        }
      ],
    },
  },
  {
    path: ":orderId/fulfillments/:orderFulfillmentId",
    pathMatch: "full",
    loadComponent: () => import("./pages/order-fulfillment-detail/order-fulfillment-detail.component").then(m => m.OrderFulfillmentDetailComponent),
    title: "Shipyard | Order #:orderId Fulfillments",
    canActivate: [
      authorizationGuard(SecurableType.Order, PermissionId.Read),
    ],
    data: {
      breadcrumb: {
        label: "Fulfillment #{orderFulfillmentId}",
        link: "/orders/{orderId}/fulfillments/:orderFulfillmentId"
      },
      parentBreadcrumbs: [
        {
          label: "Order List",
          link: "/orders",
        },
        {
          label: "Order #{orderId}",
          link: "/orders/{orderId}",
        }
      ],
    },
  },
];
