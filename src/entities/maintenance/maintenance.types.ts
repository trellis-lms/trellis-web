import type { components } from "@/shared/api/generated/openapi";

export type MaintenanceView = components["schemas"]["MaintenanceView"];
export type MaintenanceUpdate = components["schemas"]["UpdateMaintenanceRequest"];
/** What the maintenance notice shows; the form previews it before it is saved. */
export type MaintenanceConfig = Pick<MaintenanceView, "enabled" | "title" | "message">;
