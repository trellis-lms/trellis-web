"use client";
import { WORKBOOK_ROUTES } from "@/shared/constants/routes/workbook.routes";
import { HStack, Stack } from "@astryxdesign/core/Stack";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { AssessmentRuntimeContext } from "../assessment/AssessmentRuntimeContext";
import { LearnerAssessmentRuntime } from "../assessment/LearnerAssessmentRuntime";
import { useStudyPacks } from "./StudyPackContext";
import { StudyPackEditor } from "./StudyPackEditor";
import { StudyPackSharing } from "./StudyPackSharing";
import { StudyPackViewer } from "./StudyPackViewer";
import {
  PACK_ACTIONS as A,
  PACK_IDS,
  PACK_QUERY,
  PACK_ERRORS,
} from "@/entities/learning/studyPacks/studyPack.constants";
import type { PackError } from "@/entities/learning/studyPacks/studyPack.types";
import { CONTENT_AREAS } from "@/entities/instructor/questions/questionBank.constants";
import type { ContentArea } from "@/entities/instructor/questions/questionBank.types";
import { STUDY_PACK_ROUTES } from "@/shared/constants/routes/studyPack.routes";
import { LEARNER_PREVIEW_ROUTES } from "@/shared/constants/routes/learnerPreview.routes";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
const NEW_PACK = "new-pack";
export function StudyPackLibrary({ area = CONTENT_AREAS.LEARNING }: { area?: ContentArea }) {
  const tWorkbook = useTranslations("workbooks");
  const t = useTranslations("studyPacks"),
    packs = useStudyPacks(),
    query = useSearchParams();
  const [editing, setEditing] = useState<string | null>(null),
    [open, setOpen] = useState<{ packId?: string; revisionId?: string; token?: string } | null>(null),
    [search, setSearch] = useState(""),
    [link, setLink] = useState(""),
    [error, setError] = useState<PackError | null>(null),
    [rights, setRights] = useState(false),
    [claimed, setClaimed] = useState(false),
    [claimedSession, setClaimedSession] = useState<string | undefined>();
  const actor = packs.actor(area),
    owned = packs.owned(area),
    saved = packs.saved(area);
  if (editing)
    return (
      <StudyPackEditor
        key={`${actor.userId}:${editing}`}
        area={area}
        pack={owned.find((p) => p.id === editing)}
        onClose={() => setEditing(null)}
      />
    );
  if (open)
    return (
      <StudyPackViewer
        key={`${actor.userId}:${open.packId}:${open.token}`}
        area={area}
        initial={
          open.packId && open.revisionId
            ? (packs.view(open.packId, open.revisionId, area) ?? undefined)
            : undefined
        }
        token={open.token}
        onClose={() => setOpen(null)}
      />
    );
  const visible = owned.filter((p) =>
    `${p.draft.title} ${p.draft.subject} ${p.draft.topics.join(" ")}`
      .toLocaleLowerCase()
      .includes(search.toLocaleLowerCase()),
  );
  return (
    <section className="min-w-0 space-y-5">
      <Button
        variant="secondary"
        label={tWorkbook("title")}
        href={area === CONTENT_AREAS.LEARNING ? WORKBOOK_ROUTES.learning : WORKBOOK_ROUTES.teaching}
      />
      <Button
        size="sm"
        variant="ghost"
        label={t("back")}
        href={
          area === CONTENT_AREAS.LEARNING ? LEARNER_PREVIEW_ROUTES.library : STUDIO_ROUTES.studioQuestionBank
        }
      />
      <header className="flex flex-wrap items-start justify-between gap-3">
        <Stack>
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="mt-2 max-w-3xl text-sm text-fg-muted">{t("intro")}</p>
        </Stack>
        <Button
          variant="primary"
          label={t("create")}
          onClick={() => setEditing(NEW_PACK)}
          isDisabled={actor.guest || !actor.available}
        />
      </header>
      {query.has(PACK_QUERY.CLAIM) ? (
        <section className="space-y-3 rounded-control bg-info-subtle p-4">
          <p className="text-sm">{t("claimNote")}</p>
          <Button
            variant="primary"
            label={t("claimSample")}
            isDisabled={claimed}
            onClick={async () => {
              const result = await packs.claimGuest(area);
              if (result.ok) {
                setClaimed(true);
                setClaimedSession(result.sessionId);
              } else setError(result.error);
            }}
          />
          {claimed ? (
            <p role="status" className="text-sm text-success">
              {t("claimed")}
            </p>
          ) : null}
        </section>
      ) : null}
      {claimedSession ? (
        <AssessmentRuntimeContext.Provider value={packs.runtime(area)}>
          <LearnerAssessmentRuntime sessionId={claimedSession} />
        </AssessmentRuntimeContext.Provider>
      ) : null}
      <section className="space-y-3 rounded-card border border-border bg-surface p-4">
        <h2 className="font-semibold">{t("openShared")}</h2>
        <TextInput label={t("shareLink")} value={link} onChange={setLink} />
        <HStack className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            label={t("openShared")}
            isDisabled={!link.trim()}
            onClick={() => {
              try {
                const token = decodeURIComponent(
                  new URL(link, window.location.origin).pathname.split("/").at(-1) ?? "",
                );
                if (!packs.shared(token, false)) {
                  setError(PACK_ERRORS.REVOKED);
                  return;
                }
                setError(null);
                setOpen({ token });
              } catch {
                setError(PACK_ERRORS.REVOKED);
              }
            }}
          />
          <Button
            variant="ghost"
            label={t("publicSample")}
            href={STUDY_PACK_ROUTES.shared(PACK_IDS.SAMPLE_SHARE)}
          />
        </HStack>
      </section>
      <TextInput label={t("search")} value={search} onChange={setSearch} />
      <CheckboxInput label={t("rights")} value={rights} onChange={setRights} />
      <ul className="min-w-0 divide-y divide-border rounded-card border border-border bg-surface px-4">
        {visible.map((pack) => (
          <li key={pack.id} className="min-w-0 space-y-3 py-5">
            <h2 className="text-lg font-semibold break-words">{pack.draft.title}</h2>
            <p className="text-sm text-fg-muted">
              {pack.draft.subject} ·{" "}
              {t("packMeta", { items: pack.draft.items.length, versions: pack.versions.length })} ·{" "}
              {t(pack.archived ? "archived" : "private")}
            </p>
            <HStack className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="secondary"
                label={t("edit")}
                isDisabled={pack.archived}
                onClick={() => setEditing(pack.id)}
              />
              <Button
                size="sm"
                variant="primary"
                label={t("publish")}
                isDisabled={pack.archived || !rights}
                onClick={async () => {
                  const result = await packs.run(
                    {
                      kind: A.PUBLISH,
                      packId: pack.id,
                      expectedRevision: pack.revision,
                      rightsConfirmed: rights,
                    },
                    packs.generation(area),
                    area,
                  );
                  if (!result.ok) setError(result.error);
                }}
              />
              <Button
                size="sm"
                variant="secondary"
                label={t("preview")}
                isDisabled={!pack.versions.length || pack.archived}
                onClick={() => setOpen({ packId: pack.id, revisionId: pack.versions.at(-1)?.id })}
              />
              <Button
                size="sm"
                variant="ghost"
                label={t("archive")}
                isDisabled={pack.archived || !rights}
                onClick={async () => {
                  const result = await packs.run(
                    {
                      kind: A.ARCHIVE,
                      packId: pack.id,
                      expectedRevision: pack.revision,
                      rightsConfirmed: rights,
                    },
                    packs.generation(area),
                    area,
                  );
                  if (!result.ok) setError(result.error);
                }}
              />
            </HStack>
            {pack.attribution ? (
              <p className="text-xs text-fg-muted">{t("attribution", { alias: pack.attribution.alias })}</p>
            ) : null}
            {pack.versions.length ? (
              <StudyPackSharing key={`${pack.id}:${pack.versions.length}`} pack={pack} area={area} />
            ) : null}
          </li>
        ))}
      </ul>
      {!visible.length ? <EmptyState title={t("empty")} description={t("emptyNote")} /> : null}
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">{t("savedPacks")}</h2>
        <ul className="divide-y divide-border rounded-card border border-border bg-surface px-4">
          {saved.map((s) => {
            const current = packs.savedView(s.id, area);
            return (
              <li key={s.id} className="flex min-w-0 flex-wrap items-center justify-between gap-3 py-4">
                <Stack>
                  <h3 className="font-medium break-words">{s.title}</h3>
                  <p className="text-xs text-fg-muted">{t(current ? "available" : "unavailable")}</p>
                </Stack>
                <HStack className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    label={t("open")}
                    isDisabled={!current}
                    onClick={() => {
                      if (current) setOpen({ token: current.token });
                    }}
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    label={t("removeSaved")}
                    onClick={async () => {
                      const result = await packs.run(
                        { kind: A.REMOVE_SAVED, savedId: s.id },
                        packs.generation(area),
                        area,
                      );
                      if (!result.ok) setError(result.error);
                    }}
                  />
                </HStack>
              </li>
            );
          })}
        </ul>
      </section>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {t(`errors.${error}`)}
        </p>
      ) : null}
    </section>
  );
}
