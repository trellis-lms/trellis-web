import type { components } from "@/shared/api/generated/openapi";

export type MailSettings = components["schemas"]["MailSettingsView"];
export type MailSettingsRequest = components["schemas"]["MailSettingsRequest"];
export type MailTestResult = components["schemas"]["MailTestResult"];
export type MailSecurity = MailSettingsRequest["security"];
export type MailTestOutcome = MailTestResult["outcome"];

/** What the form holds: text as typed, sent only after `toMailRequest`. */
export type MailSettingsDraft = {
  host: string;
  port: number;
  security: MailSecurity;
  username: string;
  /** Empty keeps the stored password: it can never be read back. */
  password: string;
  fromName: string;
  fromAddress: string;
};
