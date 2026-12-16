import { get, put, type RequestOptions } from "@/shared/api/http";
import { MAINTENANCE_PATH } from "./maintenance.constants";
import type { MaintenanceUpdate, MaintenanceView } from "./maintenance.types";

export const maintenanceApi = {
  // Public on the backend: a visitor must learn about maintenance without signing in.
  get: (signal?: AbortSignal, cache?: Pick<RequestOptions, "next">) =>
    get<MaintenanceView>(MAINTENANCE_PATH, { signal, anonymous: true, ...cache }),
  update: (body: MaintenanceUpdate) => put<MaintenanceView>(MAINTENANCE_PATH, body),
};
