import { COMMANDS, ROLE_IDS, SCOPE_IDS } from "@/entities/identityAdmin/identityAdmin.constants";
import type { CommandKind, PreviewCommand } from "@/entities/identityAdmin/identityAdmin.types";

export function previewCommand(kind: CommandKind, values: Partial<PreviewCommand> = {}): PreviewCommand {
  return {
    kind,
    userId: "",
    name: "",
    email: "",
    role: kind === COMMANDS.GRANT || kind === COMMANDS.INVITE ? ROLE_IDS.INSTRUCTOR : null,
    scope: SCOPE_IDS.ACADEMY,
    expiresAt: null,
    reason: "",
    ...values,
  };
}
