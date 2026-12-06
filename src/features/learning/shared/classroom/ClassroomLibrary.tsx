"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { HStack } from "@astryxdesign/core/Stack";
import { CONTENT_AREAS } from "@/entities/instructor/questions/questionBank.constants";
import type { ContentArea } from "@/entities/instructor/questions/questionBank.types";
import {
  CLASSROOM_ACTIONS as A,
  CLASSROOM_JOIN_MODES as J,
  CLASSROOM_LIMITS as L,
} from "@/entities/learning/classroom/classroom.constants";
import { useClassroom } from "./ClassroomContext";
import { useClassroomAction } from "./useClassroomAction";
import { ClassroomSession } from "./ClassroomSession";
export function ClassroomLibrary({ area }: { area: ContentArea }) {
  const api = useClassroom(),
    t = useTranslations("classroom"),
    query = useSearchParams(),
    action = useClassroomAction(area);
  const [selected, setSelected] = useState<string | null>(query.get("session")),
    [title, setTitle] = useState(""),
    [classId, setClassId] = useState(""),
    [minutes, setMinutes] = useState<number>(L.DEFAULT_MINUTES),
    [joinMode, setJoinMode] = useState<string>(J.ROSTER);
  const teaching = area === CONTENT_AREAS.TEACHING;
  if (selected)
    return (
      <ClassroomSession
        key={selected + api.generation(area)}
        id={selected}
        area={area}
        onBack={() => setSelected(null)}
      />
    );
  const sessions = api.sessions(area);
  return (
    <section className="min-w-0 space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="max-w-2xl text-sm text-fg-muted">{t("intro")}</p>
        <p className="text-xs text-fg-muted">{t("mock")}</p>
      </header>
      {teaching ? (
        <form
          className="space-y-4 rounded-control border border-border p-4"
          onSubmit={async (e) => {
            e.preventDefault();
            const result = await action.run({
              kind: A.CREATE,
              classId,
              title,
              minutes,
              joinMode: joinMode === J.CODE ? J.CODE : J.ROSTER,
            });
            if (result?.ok && result.sessionId) setSelected(result.sessionId);
          }}
        >
          <h2 className="text-lg font-semibold">{t("create")}</h2>
          <TextInput label={t("sessionTitle")} value={title} onChange={setTitle} isRequired />
          <Selector
            label={t("class")}
            value={classId}
            onChange={setClassId}
            options={[
              { value: "", label: t("select") },
              ...api.classes.map((c) => ({ value: c.id, label: c.title })),
            ]}
          />
          <NumberInput
            label={t("minutes")}
            value={minutes}
            onChange={setMinutes}
            min={1}
            max={L.MINUTES}
            isIntegerOnly
          />
          <Selector
            label={t("joinMode")}
            value={joinMode}
            onChange={setJoinMode}
            options={Object.values(J).map((value) => ({ value, label: t(`joinModes.${value}`) }))}
          />
          <p className="text-sm text-fg-muted">{t("limits")}</p>
          <Button
            type="submit"
            label={t("create")}
            isDisabled={action.busy || !api.actor(area).available || !classId}
          />
          {!api.classes.length ? <p>{t("noClasses")}</p> : null}
        </form>
      ) : (
        <p className="text-sm">{t("joinNote")}</p>
      )}
      {action.error ? (
        <p role="alert" className="text-danger">
          {t(`errors.${action.error}`)}
        </p>
      ) : null}
      {!sessions.length ? (
        <EmptyState title={t("empty")} />
      ) : (
        <ul className="divide-y divide-border">
          {sessions.map((s) => (
            <li key={s.id} className="flex min-w-0 flex-wrap items-center justify-between gap-3 py-4">
              <header className="min-w-0">
                <h2 className="font-semibold break-words">{s.title}</h2>
                <p className="text-sm text-fg-muted">
                  {s.className} · {t(s.active ? "active" : "closed")}
                </p>
              </header>
              <HStack gap={2}>
                <Button label={t("open")} onClick={() => setSelected(s.id)} />
              </HStack>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
