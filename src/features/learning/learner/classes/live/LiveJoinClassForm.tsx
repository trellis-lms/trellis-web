"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { TextInput } from "@astryxdesign/core/TextInput";
import { JOIN_ERROR_MESSAGES } from "@/entities/classes/classes.constants";
import { useAcceptInvite } from "@/entities/classes/classes.queries";
import { Link } from "@/i18n/navigation";
import { getApiErrorMessage } from "@/shared/api/errors";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { UserPlus } from "@/ui/icons/lucide";

/**
 * Joins a class with the code the teacher shared. The server reads the code in any case, with or
 * without the dash or spaces, so the field sends what was typed. One submit runs at a time, so a
 * double click joins once.
 */
export function LiveJoinClassForm({ onJoined }: { onJoined?: () => void }) {
  const t = useTranslations("learnerClasses.join"),
    tRoot = useTranslations();
  const accept = useAcceptInvite();
  const [code, setCode] = useState("");
  const joined = accept.isSuccess ? accept.data : null;

  function submit() {
    if (!code.trim() || accept.isPending) return;
    accept.mutate(code, {
      onSuccess: () => {
        setCode("");
        onJoined?.();
      },
    });
  }

  return (
    <section className="flex min-w-0 flex-col gap-3 rounded-card border border-border bg-surface p-5">
      <span className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-tint-mint">
          <Icon icon={UserPlus} size="sm" />
        </span>
        <span className="min-w-0">
          <h2 className="font-semibold">{t("title")}</h2>
          <p className="text-xs text-fg-muted">{t("hint")}</p>
        </span>
      </span>
      <form
        className="flex flex-col gap-3 sm:flex-row sm:items-end"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <span className="min-w-0 flex-1">
          <TextInput
            label={t("code")}
            value={code}
            placeholder={t("placeholder")}
            autoComplete="off"
            hasSpellCheck={false}
            onChange={(value) => {
              setCode(value);
              if (!accept.isPending) accept.reset();
            }}
          />
        </span>
        <Button
          variant="primary"
          type="submit"
          label={t("submit")}
          isLoading={accept.isPending}
          isDisabled={!code.trim()}
        />
      </form>
      {accept.isError ? (
        <p role="alert" className="text-sm text-danger">
          {getApiErrorMessage(accept.error, tRoot, { codeMessages: JOIN_ERROR_MESSAGES })}
        </p>
      ) : null}
      {joined ? (
        <p role="status" className="text-sm text-success">
          {t("joinedClass", { name: joined.name })}{" "}
          <Link href={LEARNING_ROUTES.classDetail(joined.id)} className="font-medium underline">
            {t("open")}
          </Link>
        </p>
      ) : null}
    </section>
  );
}
