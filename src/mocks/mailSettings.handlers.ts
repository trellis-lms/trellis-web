import { MAIL_ERRORS, MAIL_SETTINGS_API } from "@/entities/adminMail/mailSettings.constants";
import type { MailSettings, MailSettingsRequest } from "@/entities/adminMail/mailSettings.types";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import { HTTP_HEADERS, HTTP_METHODS, HTTP_STATUS } from "@/shared/constants/http";
import { guard } from "./guard";
import { json, problem, type MockRoute } from "./router";

let stored: MailSettings = { configured: false, mailAvailable: false, passwordSet: false, version: 0 };

export const mailSettingsRoutes: MockRoute[] = [
  {
    method: HTTP_METHODS.GET,
    pattern: MAIL_SETTINGS_API.ROOT,
    handler: ({ request, path }) => {
      const session = guard(request, path, PERMISSIONS.MAIL_SETTINGS_MANAGE);
      return "error" in session ? session.error : json(stored);
    },
  },
  {
    method: HTTP_METHODS.PUT,
    pattern: MAIL_SETTINGS_API.ROOT,
    handler: async ({ request, path }) => {
      const session = guard(request, path, PERMISSIONS.MAIL_SETTINGS_MANAGE);
      if ("error" in session) return session.error;
      if (request.headers.get(HTTP_HEADERS.IF_MATCH) !== `"${stored.version}"`) {
        return problem(path, HTTP_STATUS.PRECONDITION_FAILED, MAIL_ERRORS.VERSION_MISMATCH, "Changed.");
      }
      const { password, ...body } = (await request.json()) as MailSettingsRequest;
      const now = new Date().toISOString();
      stored = {
        ...body,
        configured: true,
        mailAvailable: true,
        passwordSet: Boolean(password) || stored.passwordSet,
        passwordChangedAt: password ? now : stored.passwordChangedAt,
        version: stored.version + 1,
        updatedAt: now,
        updatedByName: session.user.displayName,
      };
      return json(stored);
    },
  },
  {
    method: HTTP_METHODS.POST,
    pattern: MAIL_SETTINGS_API.TEST,
    handler: ({ request, path }) => {
      const session = guard(request, path, PERMISSIONS.MAIL_SETTINGS_MANAGE);
      return "error" in session ? session.error : json({ outcome: "SENT" });
    },
  },
];
