import { backendOrigin } from "@/shared/api/backend";
import { mockedDomains, MOCK_DOMAIN } from "@/mocks/domains";
import { maintenanceApi } from "./maintenance.api";
import { MAINTENANCE_SERVER_REVALIDATE_SECONDS } from "./maintenance.constants";
import type { MaintenanceView } from "./maintenance.types";

/**
 * What the server learned about maintenance, handed to the client gate as its first answer:
 * `view` is the state, `failed` means the read did not work (the gate then fails open, like the
 * backend), and `skipped` means the state is mocked in the browser so the server has nothing to read.
 */
export type ServerMaintenance =
  { kind: "view"; view: MaintenanceView } | { kind: "failed" } | { kind: "skipped" };

/** Reads the state through the shared `http.ts` path, cached by Next and revalidated every few seconds. */
export async function readMaintenanceOnServer(): Promise<ServerMaintenance> {
  if (mockedDomains().has(MOCK_DOMAIN.MAINTENANCE)) return { kind: "skipped" };
  if (!backendOrigin()) return { kind: "failed" };
  try {
    const view = await maintenanceApi.get(undefined, {
      next: { revalidate: MAINTENANCE_SERVER_REVALIDATE_SECONDS },
    });
    return { kind: "view", view };
  } catch {
    // Fail open: an unreadable state must not take the site down; the backend gate still answers 503.
    return { kind: "failed" };
  }
}
