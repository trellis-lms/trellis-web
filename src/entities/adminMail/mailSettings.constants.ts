import type { MessageKey } from "@/i18n/i18n.types";
import type { MailSecurity, MailSettingsDraft, MailTestOutcome } from "./mailSettings.types";

export const MAIL_SETTINGS_API = {
  ROOT: "/api/admin/mail-settings",
  TEST: "/api/admin/mail-settings/test",
} as const;

export const MAIL_SECURITY = { STARTTLS: "STARTTLS", TLS: "TLS" } as const satisfies Record<
  MailSecurity,
  MailSecurity
>;

export const MAIL_TEST_SENT: MailTestOutcome = "SENT";

/** The submission ports the backend accepts. */
export const MAIL_PORTS = [587, 465, 2525] as const;

export const MAIL_PRESETS = {
  GMAIL: "gmail",
  BREVO: "brevo",
  RESEND: "resend",
  OTHER: "other",
} as const;
export type MailPreset = (typeof MAIL_PRESETS)[keyof typeof MAIL_PRESETS];

/** What a provider fixes; `OTHER` fixes nothing. */
export const MAIL_PRESET_VALUES: Record<MailPreset, Partial<MailSettingsDraft>> = {
  [MAIL_PRESETS.GMAIL]: { host: "smtp.gmail.com", port: 587, security: MAIL_SECURITY.STARTTLS },
  [MAIL_PRESETS.BREVO]: { host: "smtp-relay.brevo.com", port: 587, security: MAIL_SECURITY.STARTTLS },
  [MAIL_PRESETS.RESEND]: {
    host: "smtp.resend.com",
    port: 465,
    security: MAIL_SECURITY.TLS,
    username: "resend",
  },
  [MAIL_PRESETS.OTHER]: {},
};

export const EMPTY_MAIL_DRAFT: MailSettingsDraft = {
  host: "",
  port: 587,
  security: MAIL_SECURITY.STARTTLS,
  username: "",
  password: "",
  fromName: "",
  fromAddress: "",
};

export const MAIL_LIMITS = { HOST: 253, USERNAME: 254, PASSWORD: 512, FROM_NAME: 100, FROM_ADDRESS: 254 };

export const MAIL_ERRORS = {
  VERSION_MISMATCH: "MAIL_SETTINGS_VERSION_MISMATCH",
  HOST_NOT_ALLOWED: "MAIL_HOST_NOT_ALLOWED",
  HOST_UNRESOLVED: "MAIL_HOST_UNRESOLVED",
  PORT_NOT_ALLOWED: "MAIL_PORT_NOT_ALLOWED",
  USERNAME_REQUIRED: "MAIL_USERNAME_REQUIRED",
  PASSWORD_REQUIRED: "MAIL_PASSWORD_REQUIRED",
} as const;

const ERROR_MESSAGES: Partial<Record<string, MessageKey>> = {
  [MAIL_ERRORS.VERSION_MISMATCH]: "adminEmail.errors.conflict",
  [MAIL_ERRORS.HOST_NOT_ALLOWED]: "adminEmail.errors.hostNotAllowed",
  [MAIL_ERRORS.HOST_UNRESOLVED]: "adminEmail.errors.hostUnresolved",
  [MAIL_ERRORS.PORT_NOT_ALLOWED]: "adminEmail.errors.portNotAllowed",
  [MAIL_ERRORS.USERNAME_REQUIRED]: "adminEmail.errors.usernameRequired",
  [MAIL_ERRORS.PASSWORD_REQUIRED]: "adminEmail.errors.passwordRequired",
};

/** The backend types these as validation problems, whose own English detail would otherwise show. */
export const MAIL_ERROR_OPTIONS = {
  codeMessages: ERROR_MESSAGES,
  validationMessages: ERROR_MESSAGES,
} as const;
