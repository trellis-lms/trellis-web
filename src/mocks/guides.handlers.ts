import { PERMISSIONS } from "@/entities/auth/auth.constants";
import { GUIDE_PATHS } from "@/entities/guides/guides.constants";
import type { GuidePreference, HiddenGuide } from "@/entities/guides/guides.types";
import { HTTP_METHODS, HTTP_STATUS } from "@/shared/constants/http";
import { guard } from "./guard";
import { json, problem, type MockRoute } from "./router";

// Kept in the browser so a choice survives a reload, as the server's would.
const STORAGE_KEY = "trellis.mockGuides";

function readAll(): Record<string, GuidePreference[]> {
  try {
    return JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}") as Record<string, GuidePreference[]>;
  } catch {
    return {};
  }
}

const itemsOf = (userId: string) => readAll()[userId] ?? [];

function write(userId: string, items: GuidePreference[]): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...readAll(), [userId]: items }));
}

const isSame = (a: HiddenGuide, b: HiddenGuide) => a.role === b.role && a.key === b.key;

export const guideRoutes: MockRoute[] = [
  {
    method: HTTP_METHODS.GET,
    pattern: GUIDE_PATHS.LIST,
    handler: ({ request, path }) => {
      const session = guard(request, path);
      return "error" in session ? session.error : json({ items: itemsOf(session.user.id) });
    },
  },
  {
    method: HTTP_METHODS.PUT,
    pattern: GUIDE_PATHS.ITEM,
    handler: async ({ request, path, params }) => {
      const session = guard(request, path);
      if ("error" in session) return session.error;
      const role = params.role as GuidePreference["role"];
      if (role === "TEACHER" && !session.user.permissions.includes(PERMISSIONS.TEACH)) {
        return problem(path, HTTP_STATUS.FORBIDDEN, "ACCESS_DENIED", "Not allowed.");
      }
      const { enabled } = (await request.json()) as { enabled: boolean };
      const item: GuidePreference = { role, key: params.key ?? "", enabled };
      write(session.user.id, [...itemsOf(session.user.id).filter((other) => !isSame(other, item)), item]);
      return json(item);
    },
  },
  {
    method: HTTP_METHODS.POST,
    pattern: GUIDE_PATHS.IMPORT,
    handler: async ({ request, path }) => {
      const session = guard(request, path);
      if ("error" in session) return session.error;
      const { items } = (await request.json()) as { items: HiddenGuide[] };
      const stored = itemsOf(session.user.id);
      const isTeacher = session.user.permissions.includes(PERMISSIONS.TEACH);
      const added = items
        .filter((item) => isTeacher || item.role !== "TEACHER")
        .filter((item) => !stored.some((other) => isSame(other, item)))
        .map((item) => ({ ...item, enabled: false }));
      write(session.user.id, [...stored, ...added]);
      return json({ items: itemsOf(session.user.id) });
    },
  },
];
