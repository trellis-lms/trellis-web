"use client";
import { WorkbookBlocks } from "../workbooks/WorkbookBlocks";
import { HStack } from "@astryxdesign/core/Stack";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { useStudyPacks } from "./StudyPackContext";
import type { PackView } from "@/entities/learning/studyPacks/studyPack.selectors";
import {
  PACK_ACTIONS as A,
  PACK_IDS,
  PACK_TEXT_MIME,
  PACK_RESOURCE_KINDS,
  PACK_ITEM_KINDS as K,
  PACK_ERRORS,
} from "@/entities/learning/studyPacks/studyPack.constants";
import type { PackError } from "@/entities/learning/studyPacks/studyPack.types";
import type { ContentArea } from "@/entities/instructor/questions/questionBank.types";
import { CONTENT_AREAS } from "@/entities/instructor/questions/questionBank.constants";
import { QUESTION_KINDS } from "@/entities/learning/studio/studio.constants";
import { randomId } from "@/shared/lib/id";
import { AssessmentRuntimeContext } from "../assessment/AssessmentRuntimeContext";
import { LearnerAssessmentRuntime } from "../assessment/LearnerAssessmentRuntime";
import { useRouter } from "@/i18n/navigation";
import { AUTH_ROUTES, REDIRECT_PARAM } from "@/shared/constants/routes/auth.routes";
import { STUDY_PACK_ROUTES } from "@/shared/constants/routes/studyPack.routes";
import { buildUrl } from "@/shared/lib/url";
const DOWNLOAD_ANCHOR = "a",
  TEXT_EXTENSION = ".txt";
export function StudyPackViewer({
  initial,
  token,
  guest = false,
  area = CONTENT_AREAS.LEARNING,
  onClose,
}: {
  initial?: PackView;
  token?: string;
  guest?: boolean;
  area?: ContentArea;
  onClose?: () => void;
}) {
  const t = useTranslations("studyPacks"),
    packs = useStudyPacks(),
    router = useRouter();
  const [guestId] = useState(() => randomId(PACK_IDS.GUEST)),
    [sessionId, setSessionId] = useState<string | null>(null),
    [error, setError] = useState<PackError | null>(null),
    [done, setDone] = useState(false);
  const view = token
    ? packs.shared(token, guest)
    : initial
      ? packs.view(initial.id, initial.revisionId, area)
      : null;
  if (!view) return <EmptyState title={t("unavailable")} description={t("unavailableNote")} />;
  const runtime = guest ? packs.guestRuntime(guestId) : packs.runtime(area);
  const sessionIds = runtime.deliveries
    .filter((s) => s.pack?.packId === view.id && s.pack.revisionId === view.revisionId && s.history.length)
    .map((s) => s.id);
  const guestSubmitted =
    guest &&
    runtime.deliveries.some(
      (s) => s.id === sessionId && sessionIds.includes(s.id) && s.history.some((a) => a.receipt),
    );
  async function action(kind: typeof A.SAVE_SHARED | typeof A.COPY) {
    if (!token) return;
    const result = await packs.run({ kind, token }, packs.generation(area), area);
    if (result.ok) setDone(true);
    else setError(result.error);
  }
  return (
    <section className="min-w-0 space-y-5">
      {onClose ? <Button variant="ghost" size="sm" label={t("back")} onClick={onClose} /> : null}
      <header>
        <p className="text-xs text-fg-muted">
          {t("version", { number: view.number })} · {view.subject}
        </p>
        <h2 className="mt-2 text-2xl font-semibold break-words">{view.title}</h2>
        <p className="mt-2 text-sm text-fg-muted">{view.alias}</p>
        <p className="mt-3 text-sm break-words whitespace-pre-wrap">{view.description}</p>
      </header>
      {view.attribution ? (
        <p className="text-xs text-fg-muted">{t("attribution", { alias: view.attribution.alias })}</p>
      ) : null}
      <p className="rounded-control bg-info-subtle p-3 text-sm">{t(guest ? "guestNote" : "practiceNote")}</p>
      <ol className="divide-y divide-border rounded-card border border-border bg-surface px-4">
        {view.items.map((item) => (
          <li key={item.order} className="min-w-0 space-y-2 py-4">
            <h3 className="font-medium break-words">{item.available ? item.title : t("unavailable")}</h3>
            <p className="text-xs text-fg-muted">{t(`itemKinds.${item.kind}`)}</p>
            {item.available && item.kind === K.WORKBOOK && item.view ? (
              <>
                <WorkbookBlocks view={item.view} />
                {!guest ? (
                  <Button
                    variant="secondary"
                    label={t("practice")}
                    onClick={async () => {
                      const result = await packs.workbookPractice(
                        item.workbookId,
                        item.revisionId,
                        token,
                        area,
                      );
                      if (result.ok) setSessionId(result.sessionId ?? null);
                      else setError(result.error);
                    }}
                  />
                ) : null}
              </>
            ) : null}
            {item.available && item.kind === K.RESOURCE ? (
              <>
                {item.body ? <p className="text-sm break-words whitespace-pre-wrap">{item.body}</p> : null}
                <p className="text-xs break-all text-fg-muted">
                  {t("resourceMeta", { bytes: item.sizeBytes, checksum: item.checksum })}
                </p>
                {item.url ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    label={t("openLink")}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  />
                ) : item.resourceKind === PACK_RESOURCE_KINDS.DOCUMENT ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    label={t("download")}
                    onClick={() => {
                      const current = token
                        ? packs.shared(token, guest)
                        : packs.view(view.id, view.revisionId, area);
                      const fresh = current?.items.find(
                        (i) =>
                          i.available &&
                          i.kind === K.RESOURCE &&
                          i.resourceId === item.resourceId &&
                          i.version === item.version,
                      );
                      if (!fresh?.available || fresh.kind !== K.RESOURCE) {
                        setError(PACK_ERRORS.REVOKED);
                        return;
                      }
                      const url = URL.createObjectURL(new Blob([fresh.body], { type: PACK_TEXT_MIME }));
                      const link = document.createElement(DOWNLOAD_ANCHOR);
                      link.href = url;
                      link.download = fresh.title.endsWith(TEXT_EXTENSION)
                        ? fresh.title
                        : `${fresh.title}.txt`;
                      link.click();
                      URL.revokeObjectURL(url);
                    }}
                  />
                ) : null}
              </>
            ) : item.available && item.kind === K.RECALL ? (
              <details>
                <summary className="cursor-pointer text-sm">{t("recallReveal")}</summary>
                <p className="mt-2 text-sm break-words whitespace-pre-wrap">{item.example}</p>
              </details>
            ) : null}
          </li>
        ))}
      </ol>
      <HStack className="flex flex-wrap gap-2">
        <Button
          variant="primary"
          label={t(guest ? "trySample" : "practice")}
          isDisabled={
            !view.items.some(
              (i) =>
                i.available && i.kind === K.QUESTION && (!guest || i.questionKind !== QUESTION_KINDS.ESSAY),
            )
          }
          onClick={async () => {
            const result = await packs.practice(
              view.id,
              view.revisionId,
              token,
              guest ? guestId : undefined,
              area,
            );
            if (result.ok && result.sessionId) {
              setSessionId(result.sessionId);
              setError(null);
            } else if (!result.ok) setError(result.error);
          }}
        />
        {!guest && token ? (
          <>
            <Button
              variant="secondary"
              label={t("saveShared")}
              onClick={() => {
                void action(A.SAVE_SHARED);
              }}
            />
            <Button
              variant="secondary"
              label={t("copy")}
              isDisabled={!view.canCopy}
              onClick={() => {
                void action(A.COPY);
              }}
            />
          </>
        ) : null}
      </HStack>
      <AssessmentRuntimeContext.Provider value={runtime}>
        {[...new Set([...sessionIds, ...(sessionId ? [sessionId] : [])])].map((id) => (
          <LearnerAssessmentRuntime key={id} sessionId={id} />
        ))}
      </AssessmentRuntimeContext.Provider>
      {guest && token ? (
        <Button
          variant="secondary"
          label={t(packs.actor(area).guest ? "saveAfterSignIn" : "claimSample")}
          isDisabled={!guestSubmitted}
          onClick={async () => {
            const result = await packs.saveGuest(token, guestId, area);
            if (!result.ok) {
              setError(result.error);
              return;
            }
            if (packs.actor(area).guest)
              router.push(
                buildUrl("", AUTH_ROUTES.login, undefined, {
                  [REDIRECT_PARAM]: buildUrl("", STUDY_PACK_ROUTES.learning, undefined, { claim: true }),
                }),
              );
            else setDone(true);
          }}
        />
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {t(`errors.${error}`)}
        </p>
      ) : null}
      {done ? (
        <p role="status" className="text-sm text-success">
          {t("saved")}
        </p>
      ) : null}
    </section>
  );
}
