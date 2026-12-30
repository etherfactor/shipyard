import { z } from "zod";
import { DateTimeZ } from "../../../shared/types/datetime/datetime";
import { GuidZ } from "../../../shared/types/guid/guid";
import { AppValidators, formFactoryForModel } from "../../../shared/utilities/form/form.util";
import { CarrierZ } from "../../carrier/models/carrier";
import { UserZ } from "../../user/models/user";
import { StatusType } from "./status-type";
import { TrackingUpdateZ } from "./tracking-update";

export const PackageZ = z.object({
  id: z.number().int(),
  createdAt: DateTimeZ,
  modifiedAt: DateTimeZ,
  carrierId: z.number(),
  carrier: CarrierZ.nullish(),
  trackingNumber: z.string(),
  contents: z.string(),
  estimatedDeliveryAt: DateTimeZ.nullish(),
  lastPollAt: DateTimeZ,
  nextPollAt: DateTimeZ,
  lastTrackingStatusType: z.enum(StatusType),
  isDelivered: z.boolean(),
  trackingUpdates: z.array(TrackingUpdateZ).nullish(),
  receivedAt: DateTimeZ.nullish(),
  receivedByUserId: GuidZ.nullish(),
  receivedByUser: z.lazy(() => UserZ).nullish(),
  resolvedAt: DateTimeZ.nullish(),
  resolvedByUserId: GuidZ.nullish(),
  resolvedByUser: z.lazy(() => UserZ).nullish(),
  resolvedReason: z.string().nullish(),
});

export interface Package extends z.infer<typeof PackageZ> { }

export type PackageF = Omit<Package, "carrier" | "trackingUpdates" | "receivedByUser" | "resolvedByUser">;

export const packageForm = formFactoryForModel<PackageF>(($form, model) => ({
  id: [model.id],
  createdAt: [model.createdAt],
  modifiedAt: [model.modifiedAt],
  carrierId: [model.carrierId, AppValidators.required],
  trackingNumber: [model.trackingNumber, AppValidators.required],
  contents: [model.contents],
  estimatedDeliveryAt: [model.estimatedDeliveryAt],
  lastPollAt: [model.lastPollAt],
  nextPollAt: [model.nextPollAt],
  lastTrackingStatusType: [model.lastTrackingStatusType],
  isDelivered: [model.isDelivered],
  receivedAt: [model.receivedAt],
  receivedByUserId: [model.receivedByUserId],
  resolvedAt: [model.resolvedAt],
  resolvedByUserId: [model.resolvedByUserId],
  resolvedReason: [model.resolvedReason],
}));
