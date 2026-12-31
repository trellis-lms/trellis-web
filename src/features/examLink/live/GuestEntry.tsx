"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { RESULT_STATUS } from "@/entities/examAttempts/examAttempts.constants";
import { EXAM_LINK_STATES, EXAM_LINK_VIEWERS, GUEST_LIMITS } from "@/entities/examLinks/examLinks.constants";
import { useForgetGuest, useStartAsGuest } from "@/entities/examLinks/examLinks.queries";
import type { ExamLink, GuestDetails } from "@/entities/examLinks/examLinks.types";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { AUTH_ROUTES, REDIRECT_PARAM } from "@/shared/constants/routes/auth.routes";
import { EXAM_LINK_ROUTES } from "@/shared/constants/routes/examLink.routes";
import { fieldError } from "@/shared/lib/formStatus";
import { exitFullScreen } from "@/shared/lib/fullScreen";
import { GuestAttempts } from "./GuestAttempts";
import { LinkAttempts } from "./LinkAttempts";

// Only a guest who has handed in needs the question-by-question view.
const GuestResult = dynamic(() => import("./GuestResult").then((module) => module.GuestResult));

/** The server has the last word; this only catches a slip before the request. */
const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Someone without an account: a name, then the paper; the browser remembers them for this link. */
export function GuestEntry({ code, link }: { code: string; link: ExamLink }) {
  const isKnown = link.viewer === EXAM_LINK_VIEWERS.SEATED;
  const { assignment } = link;
  // Held here: the first start turns the new guest into a known one, and that must not lose the way on.
  const start = useStartAsGuest(code),
    router = useRouter();
  const starting: StartProps = {
    link,
    isStarting: start.isPending,
    error: start.error,
    onStart: (details) =>
      start.mutate(details, {
        onSuccess: () => router.push(EXAM_LINK_ROUTES.take(code)),
        onError: exitFullScreen,
      }),
  };
  const resultId =
    assignment?.resultStatus === RESULT_STATUS.RELEASED
      ? assignment.resultAttemptId
      : assignment?.lastHandedInAttemptId;
  return (
    <>
      {isKnown ? (
        <KnownGuest code={code} {...starting} />
      ) : link.state === EXAM_LINK_STATES.OPEN ? (
        <NewGuest {...starting} />
      ) : null}
      {resultId ? (
        <GuestAttempts code={code} attemptId={resultId}>
          <GuestResult attemptId={resultId} />
        </GuestAttempts>
      ) : null}
    </>
  );
}

type StartProps = {
  link: ExamLink;
  isStarting: boolean;
  error: unknown;
  onStart: (details: GuestDetails | null) => void;
};

function NewGuest({ link, isStarting, error, onStart }: StartProps) {
  const t = useTranslations("examLink"),
    pathname = usePathname();
  const [name, setName] = useState(""),
    [email, setEmail] = useState(""),
    [isChecked, setIsChecked] = useState(false);
  const isNameMissing = !name.trim(),
    isEmailWrong = Boolean(email.trim()) && !EMAIL_SHAPE.test(email.trim());
  function submit() {
    setIsChecked(true);
    if (isNameMissing || isEmailWrong) {
      exitFullScreen();
      return;
    }
    onStart({ name: name.trim(), ...(email.trim() ? { email: email.trim() } : {}) });
  }
  return (
    <LinkAttempts
      link={link}
      isGuest
      isStarting={isStarting}
      error={error}
      onStart={submit}
      onResume={submit}
    >
      <div className="space-y-4 border-t border-border pt-4">
        <p className="text-sm text-fg-muted">
          {t("signInFirst")}{" "}
          <Link
            href={{ pathname: AUTH_ROUTES.login, query: { [REDIRECT_PARAM]: pathname } }}
            className="text-fg-brand underline"
          >
            {t("signInButton")}
          </Link>
        </p>
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">{t("guestTitle")}</h2>
          <p className="text-sm text-fg-muted">{t("guestNote")}</p>
        </div>
        <p className="rounded-control bg-canvas p-3 text-xs text-fg-muted">{t("keepNote")}</p>
        <TextInput
          label={t("nameLabel")}
          value={name}
          onChange={(value) => setName(value.slice(0, GUEST_LIMITS.NAME_MAX))}
          isRequired
          autoComplete="name"
          status={fieldError(isChecked && isNameMissing ? t("nameRequired") : undefined)}
        />
        <TextInput
          label={t("emailLabel")}
          description={t("emailHint")}
          type="email"
          value={email}
          onChange={(value) => setEmail(value.slice(0, GUEST_LIMITS.EMAIL_MAX))}
          isOptional
          autoComplete="email"
          status={fieldError(isChecked && isEmailWrong ? t("emailInvalid") : undefined)}
        />
        <p className="text-xs text-fg-muted">{t("sameBrowser")}</p>
      </div>
    </LinkAttempts>
  );
}

function KnownGuest({ code, link, isStarting, error, onStart }: StartProps & { code: string }) {
  const t = useTranslations("examLink"),
    router = useRouter();
  return (
    <LinkAttempts
      link={link}
      isGuest
      isStarting={isStarting}
      error={error}
      onStart={() => onStart(null)}
      onResume={() => router.push(EXAM_LINK_ROUTES.take(code))}
    >
      <WhoIsTaking code={code} name={link.guestName ?? t("someone")} />
      <p className="text-sm text-fg-muted">{t("sameBrowser")}</p>
    </LinkAttempts>
  );
}

/**
 * Who this browser remembers. On a shared computer the next person starts as themselves, and the
 * paper here is closed.
 */
function WhoIsTaking({ code, name }: { code: string; name: string }) {
  const t = useTranslations("examLink"),
    forget = useForgetGuest(code);
  const [isAsking, setIsAsking] = useState(false);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-2 text-sm">
        <p className="min-w-0 break-words">{t("guestAs", { name })}</p>
        {isAsking ? null : (
          <Button size="sm" variant="ghost" label={t("notYou")} onClick={() => setIsAsking(true)} />
        )}
      </div>
      {isAsking ? (
        <div className="space-y-3 rounded-control bg-warning-subtle p-3 text-sm">
          <p className="break-words">{t("notYouNote", { name })}</p>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="destructive"
              label={t("notYouConfirm")}
              isLoading={forget.isPending}
              onClick={() => forget.mutate()}
            />
            <Button size="sm" variant="ghost" label={t("notYouCancel")} onClick={() => setIsAsking(false)} />
          </div>
        </div>
      ) : null}
    </div>
  );
}
