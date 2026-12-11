"use client";
import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Selector } from "@astryxdesign/core/Selector";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack } from "@astryxdesign/core/Stack";
import { canWriteQuestionBank } from "@/entities/instructor/questions/questionBank.preview";
import { richTextFromPlain } from "@/ui/editor/richText.document";
import { useInstructorPreview } from "@/features/learning/studio/shared/preview/InstructorPreviewContext";
import { useWorkbooks } from "./WorkbookContext";
import { WorkbookBlockEditor } from "./WorkbookBlockEditor";
import { WorkbookBlocks } from "./WorkbookBlocks";
import { workbookView } from "@/entities/learning/workbooks/workbook.selectors";
import { QuestionPayloadView } from "../content/QuestionPayloadView";
import { PackResourceManager } from "../studyPacks/PackResourceManager";
import {
  WORKBOOK_ACTIONS as A,
  WORKBOOK_BLOCKS as B,
} from "@/entities/learning/workbooks/workbook.constants";
import type { Workbook, WorkbookDraft, WorkbookBlock } from "@/entities/learning/workbooks/workbook.types";
import type { ContentArea } from "@/entities/instructor/questions/questionBank.types";
import { CONTENT_AREAS } from "@/entities/instructor/questions/questionBank.constants";
import { WORKBOOK_ROUTES } from "@/shared/constants/routes/workbook.routes";
import { useWorkspaceNavigation } from "../WorkspaceNavigationContext";
export function WorkbookEditor({
  workbook,
  area,
  onClose,
}: {
  workbook?: Workbook;
  area: ContentArea;
  onClose: () => void;
}) {
  const t = useTranslations("workbooks"),
    api = useWorkbooks(),
    preview = useInstructorPreview(),
    navigation = useWorkspaceNavigation();
  const actor = preview.contentActor(area),
    banks = preview.model.questionBanks.filter((b) => canWriteQuestionBank(actor.persona, b, actor.userId));
  const [draft, setDraft] = useState<WorkbookDraft>(() =>
    structuredClone(
      workbook?.draft ?? {
        title: "",
        subject: banks[0]?.subject ?? "",
        description: "",
        bankId: banks[0]?.id ?? "",
        blocks: [],
      },
    ),
  );
  const [identity, setIdentity] = useState({ id: workbook?.id ?? null, revision: workbook?.revision ?? 0 }),
    [dirty, setDirty] = useState(false),
    [kind, setKind] = useState<WorkbookBlock["kind"]>(B.TEXT),
    [error, setError] = useState<string | null>(null),
    [blockError, setBlockError] = useState<string | null>(null),
    [busy, setBusy] = useState(false),
    [status, setStatus] = useState<string | null>(null),
    [showPreview, setShowPreview] = useState(false),
    [discarding, setDiscarding] = useState(false);
  const sequence = useRef(1),
    lock = useRef(false),
    navigationKey = area === CONTENT_AREAS.LEARNING ? WORKBOOK_ROUTES.learning : WORKBOOK_ROUTES.teaching;
  function change(value: WorkbookDraft) {
    setDraft(value);
    setDirty(true);
    setStatus(null);
    navigation?.markDirty(navigationKey, true);
  }
  function newId() {
    let id = `workbook-block-${sequence.current++}`;
    while (draft.blocks.some((b) => b.id === id)) id = `workbook-block-${sequence.current++}`;
    return id;
  }
  function add() {
    const id = newId();
    let block: WorkbookBlock;
    switch (kind) {
      case B.TEXT:
      case B.PASSAGE:
      case B.TABLE:
      case B.EXPLANATION:
        block = { id, kind, document: richTextFromPlain("") };
        break;
      case B.CHECKLIST:
        block = { id, kind, items: [] };
        break;
      case B.QUESTION:
      case B.OPEN:
        block = { id, kind, revisionId: "" };
        break;
      case B.RUBRIC:
        block = { id, kind, rubricId: "" };
        break;
      case B.RECALL:
        block = { id, kind, itemId: "", revision: 1, ownerId: actor.userId ?? "" };
        break;
      case B.IMAGE:
        block = { id, kind, resourceId: "", version: 1, alt: "" };
        break;
      case B.RESOURCE:
        block = { id, kind, resourceId: "", version: 1 };
        break;
    }
    change({ ...draft, blocks: [...draft.blocks, block] });
  }
  async function run(publish: boolean) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError(null);
    setBlockError(null);
    const result = await api.run(
      publish && identity.id
        ? { kind: A.PUBLISH, workbookId: identity.id, expectedRevision: identity.revision }
        : { kind: A.SAVE, workbookId: identity.id, expectedRevision: identity.revision, draft },
      api.generation(area),
      area,
    );
    lock.current = false;
    setBusy(false);
    if (!result.ok) {
      setError(t(`errors.${result.error}`));
      setBlockError(result.blockId ?? null);
      return;
    }
    setIdentity({ id: result.workbookId ?? identity.id, revision: identity.revision + 1 });
    setDirty(false);
    navigation?.markDirty(navigationKey, false);
    setStatus(t(publish ? "published" : "saved"));
  }
  const temporaryId = identity.id ?? "workbook-preview",
    version = { ...draft, id: "workbook-preview:revision", number: 1, at: api.now() };
  const view = workbookView(
    {
      ...preview.model,
      workbooks: [
        {
          id: temporaryId,
          ownerId: actor.userId ?? "",
          archived: false,
          revision: 1,
          draft,
          versions: [version],
        },
      ],
    },
    temporaryId,
    version.id,
    true,
  );
  if (showPreview && view)
    return (
      <section className="space-y-5">
        <Button label={t("back")} onClick={() => setShowPreview(false)} />
        <h2 className="text-xl font-semibold">{draft.title}</h2>
        <WorkbookBlocks
          view={view}
          question={(id) => {
            const q = preview.model.questionBank.flatMap((q) => q.revisions).find((r) => r.id === id);
            return q ? (
              <QuestionPayloadView payload={q.payload} showAnswers={false} />
            ) : (
              <p>{t("unavailable")}</p>
            );
          }}
        />
      </section>
    );
  return (
    <section className="min-w-0 space-y-5" aria-busy={busy}>
      <h2 className="text-xl font-semibold">{t(workbook ? "edit" : "create")}</h2>
      <Grid className="grid gap-4 sm:grid-cols-2">
        <TextInput label={t("name")} value={draft.title} onChange={(title) => change({ ...draft, title })} />
        <TextInput
          label={t("subject")}
          value={draft.subject}
          onChange={(subject) => change({ ...draft, subject })}
        />
        <Selector
          label={t("bank")}
          value={draft.bankId}
          isDisabled={draft.blocks.length > 0}
          options={banks.map((b) => ({ value: b.id, label: b.name }))}
          onChange={(bankId) => change({ ...draft, bankId })}
        />
      </Grid>
      <TextArea
        label={t("summary")}
        value={draft.description}
        onChange={(description) => change({ ...draft, description })}
      />
      <PackResourceManager area={area} />
      <ol className="space-y-5">
        {draft.blocks.map((block, index) => (
          <li
            key={block.id}
            id={block.id}
            className="min-w-0 space-y-3 rounded-control border border-border p-4"
          >
            <h3 className="font-semibold">
              {index + 1}. {t(`blocks.${block.kind}`)}
            </h3>
            <WorkbookBlockEditor
              block={block}
              bankId={draft.bankId}
              area={area}
              onChange={(next) =>
                change({ ...draft, blocks: draft.blocks.map((b) => (b.id === block.id ? next : b)) })
              }
            />
            <HStack className="flex flex-wrap gap-2">
              {[-1, 1].map((offset) => (
                <Button
                  key={offset}
                  variant="ghost"
                  label={t(offset < 0 ? "up" : "down")}
                  isDisabled={index + offset < 0 || index + offset >= draft.blocks.length}
                  onClick={() => {
                    const blocks = [...draft.blocks];
                    blocks.splice(index, 1);
                    blocks.splice(index + offset, 0, block);
                    change({ ...draft, blocks });
                  }}
                />
              ))}
              <Button
                variant="ghost"
                label={t("duplicate")}
                onClick={() => {
                  const id = newId(),
                    duplicate = structuredClone(block);
                  duplicate.id = id;
                  if (duplicate.kind === B.CHECKLIST)
                    duplicate.items = duplicate.items.map((i, index) => ({
                      ...i,
                      id: `${id}:check-${index + 1}`,
                    }));
                  const blocks = [...draft.blocks];
                  blocks.splice(index + 1, 0, duplicate);
                  change({ ...draft, blocks });
                }}
              />
              <Button
                variant="ghost"
                label={t("remove")}
                onClick={() => change({ ...draft, blocks: draft.blocks.filter((b) => b.id !== block.id) })}
              />
            </HStack>
            {blockError === block.id ? (
              <p role="alert" className="text-danger">
                {t("blockError", { id: index + 1 })}
              </p>
            ) : null}
          </li>
        ))}
      </ol>
      <Selector
        label={t("blockKind")}
        value={kind}
        options={Object.values(B).map((value) => ({ value, label: t(`blocks.${value}`) }))}
        onChange={(value) => {
          const next = Object.values(B).find((v) => v === value);
          if (next) setKind(next);
        }}
      />
      <Button label={t("addBlock")} variant="secondary" onClick={add} />
      {error ? (
        <p role="alert" className="text-danger">
          {error}
        </p>
      ) : null}
      {status ? (
        <p role="status" className="text-success">
          {status}
        </p>
      ) : null}
      {dirty ? <p className="text-sm text-fg-muted">{t("dirty")}</p> : null}
      <HStack className="flex flex-wrap gap-2">
        <Button
          label={t("save")}
          isDisabled={busy || !banks.length}
          onClick={() => {
            void run(false);
          }}
        />
        <Button
          label={t("publish")}
          variant="secondary"
          isDisabled={busy || dirty || !identity.id}
          onClick={() => {
            void run(true);
          }}
        />
        <Button label={t("preview")} variant="secondary" onClick={() => setShowPreview(true)} />
        <Button
          label={t("close")}
          variant="ghost"
          onClick={() => (dirty ? setDiscarding(true) : onClose())}
        />
      </HStack>
      <Dialog isOpen={discarding} onOpenChange={setDiscarding} purpose="required">
        <DialogHeader title={t("unsaved")} />
        <HStack className="mt-4 flex flex-wrap gap-3">
          <Button label={t("stay")} onClick={() => setDiscarding(false)} />
          <Button
            label={t("discard")}
            variant="secondary"
            onClick={() => {
              navigation?.markDirty(navigationKey, false);
              onClose();
            }}
          />
        </HStack>
      </Dialog>
    </section>
  );
}
