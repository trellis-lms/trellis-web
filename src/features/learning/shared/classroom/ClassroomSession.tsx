"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { HStack } from "@astryxdesign/core/Stack";
import type { ContentArea } from "@/entities/instructor/questions/questionBank.types";
import {
  CLASSROOM_ACTIONS as A,
  CLASSROOM_JOIN_MODES as J,
  CLASSROOM_LIMITS as L,
  CLASSROOM_POLL_STATES as P,
} from "@/entities/learning/classroom/classroom.constants";
import { formatDateTime } from "@/shared/lib/format";
import { useClassroom } from "./ClassroomContext";
import { useClassroomPolling } from "./useClassroomPolling";
import { useClassroomAction } from "./useClassroomAction";
import { ClassroomRounds } from "./ClassroomRounds";
import { ClassroomInbox } from "./ClassroomInbox";
import { ClassroomExit } from "./ClassroomExit";
export function ClassroomSession({
  id,
  area,
  onBack,
}: {
  id: string;
  area: ContentArea;
  onBack: () => void;
}) {
  const api = useClassroom(),
    t = useTranslations("classroom"),
    locale = useLocale();
  const [qPage, setQPage] = useState(0),
    [exitPage, setExitPage] = useState(0),
    [code, setCode] = useState(""),
    [minutes, setMinutes] = useState<number>(L.ROUND_MINUTES);
  const poll = useClassroomPolling(id, area, qPage, exitPage),
    action = useClassroomAction(area, poll.refresh),
    view = poll.view;
  return (
    <section className="min-w-0 space-y-6">
      <HStack gap={2} wrap="wrap">
        <Button variant="ghost" label={t("back")} onClick={onBack} />
        <Button
          variant="secondary"
          label={t("refresh")}
          onClick={poll.refresh}
          isDisabled={poll.state.status === P.LOADING}
        />
      </HStack>
      <p role="status" className="text-xs text-fg-muted">
        {t(`poll.${poll.state.status}`, { seconds: poll.state.delay / 1000 })}
      </p>
      {poll.state.status === P.ERROR ? (
        <p role="alert" className="text-danger">
          {t("pollError")}
        </p>
      ) : null}
      {view ? (
        <>
          <header className="space-y-2">
            <h1 className="text-2xl font-semibold break-words">{view.title}</h1>
            <p className="text-sm">
              {view.className} · {t(view.active ? "active" : "closed")}
            </p>
            <p className="text-sm">{t("endsAt", { date: formatDateTime(view.endsAt, locale) })}</p>
            <p className="text-xs text-fg-muted">{t("mock")}</p>
          </header>
          <p>{t("participants", { joined: view.joinedCount, roster: view.rosterCount })}</p>
          {view.role === "teacher" ? (
            <section className="space-y-3">
              <p className="text-sm break-all">{t("joinCode", { code: view.joinCode ?? "" })}</p>
              <HStack gap={2} wrap="wrap">
                {view.active || (view.expired && view.state === "open") ? (
                  <Button
                    label={t("closeSession")}
                    isDisabled={action.busy}
                    onClick={() => {
                      void action.run({ kind: A.CLOSE, sessionId: id, expectedRevision: view.revision });
                    }}
                  />
                ) : view.state === "closed" ? (
                  <>
                    <NumberInput
                      label={t("reopenMinutes")}
                      value={minutes}
                      onChange={setMinutes}
                      min={1}
                      max={L.MINUTES}
                      isIntegerOnly
                    />
                    <Button
                      label={t("reopen")}
                      isDisabled={action.busy}
                      onClick={() => {
                        void action.run({
                          kind: A.REOPEN,
                          sessionId: id,
                          expectedRevision: view.revision,
                          minutes,
                        });
                      }}
                    />
                  </>
                ) : null}
              </HStack>
              <p className="text-xs text-fg-muted">{t("reopenNote")}</p>
            </section>
          ) : !view.joined && view.active ? (
            <section className="space-y-3">
              {view.joinMode === J.CODE ? (
                <TextInput label={t("code")} value={code} onChange={setCode} />
              ) : null}
              <Button
                label={t("join")}
                isDisabled={action.busy}
                onClick={() => {
                  void action.run({ kind: A.JOIN, sessionId: id, code });
                }}
              />
            </section>
          ) : null}
          {view.role === "teacher" || view.joined ? (
            <>
              <ClassroomRounds view={view} area={area} refresh={poll.refresh} />
              <ClassroomInbox view={view} area={area} refresh={poll.refresh} onPage={setQPage} />
              <ClassroomExit
                key={view.exit?.id ?? id}
                view={view}
                area={area}
                refresh={poll.refresh}
                page={exitPage}
                onPage={setExitPage}
              />
            </>
          ) : null}
          <p className="text-sm">{t("unresolved", { count: view.unresolved })}</p>
          {action.error ? (
            <p role="alert" className="text-danger">
              {t(`errors.${action.error}`)}
            </p>
          ) : null}
          <details className="space-y-3 border-t border-border pt-3">
            <summary className="cursor-pointer text-sm">{t("diagnostics")}</summary>
            <p className="text-sm text-fg-muted">{t("bounds")}</p>
            <Button
              label={t("failPoll")}
              variant="secondary"
              onClick={() => {
                api.failNextPoll();
                poll.refresh();
              }}
            />
          </details>
        </>
      ) : poll.state.status !== P.LOADING ? (
        <p>{t("unavailable")}</p>
      ) : null}
    </section>
  );
}
