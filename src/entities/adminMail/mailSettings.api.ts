import { get, post, put } from "@/shared/api/http";
import { HTTP_HEADERS } from "@/shared/constants/http";
import { MAIL_SETTINGS_API } from "./mailSettings.constants";
import type { MailSettings, MailSettingsRequest, MailTestResult } from "./mailSettings.types";

export const mailSettingsApi = {
  read: (signal?: AbortSignal) => get<MailSettings>(MAIL_SETTINGS_API.ROOT, { signal }),

  save: (body: MailSettingsRequest, version: number) =>
    put<MailSettings>(MAIL_SETTINGS_API.ROOT, body, {
      headers: { [HTTP_HEADERS.IF_MATCH]: `"${version}"` },
    }),

  test: (body: MailSettingsRequest) => post<MailTestResult>(MAIL_SETTINGS_API.TEST, body),
};
