"use client";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack, Stack } from "@astryxdesign/core/Stack";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Button } from "@astryxdesign/core/Button";
import { useStudyPacks } from "./StudyPackContext";
import { PackResourceManager } from "./PackResourceManager";
import { PACK_ACTIONS as A } from "@/entities/learning/studyPacks/studyPack.constants";
import type { StudyPack, PackDraft, PackError } from "@/entities/learning/studyPacks/studyPack.types";
import { packItemKey } from "@/entities/learning/studyPacks/studyPack.sources";
import { CONTENT_AREAS } from "@/entities/instructor/questions/questionBank.constants";
import type { ContentArea } from "@/entities/instructor/questions/questionBank.types";
import { useWorkspaceNavigation } from "../WorkspaceNavigationContext";
import { STUDY_PACK_ROUTES } from "@/shared/constants/routes/studyPack.routes";
const EMPTY_DRAFT: PackDraft = {
  title: "",
  subject: "",
  topics: [],
  description: "",
  publicAlias: "",
  items: [],
};
export function StudyPackEditor({
  area,
  pack,
  onClose,
}: {
  area: ContentArea;
  pack?: StudyPack;
  onClose: () => void;
}) {
  const t = useTranslations("studyPacks"),
    packs = useStudyPacks(),
    navigation = useWorkspaceNavigation();
  const [draft, setDraft] = useState<PackDraft>(() => structuredClone(pack?.draft ?? EMPTY_DRAFT)),
    [search, setSearch] = useState(""),
    [error, setError] = useState<PackError | null>(null),
    [busy, setBusy] = useState(false),
    [saved, setSaved] = useState(false);
  const [expectedRevision] = useState(pack?.revision ?? 0),
    [initialDraft] = useState(() => structuredClone(pack?.draft ?? EMPTY_DRAFT)),
    [discarding, setDiscarding] = useState(false);
  const navigationKey =
    area === CONTENT_AREAS.LEARNING ? STUDY_PACK_ROUTES.learning : STUDY_PACK_ROUTES.teaching;
  const candidates = packs
    .candidates(area)
    .filter((c) => c.title.toLocaleLowerCase().includes(search.toLocaleLowerCase()));
  function change(next: PackDraft) {
    setDraft(next);
    setSaved(false);
    navigation?.markDirty(navigationKey, true);
  }
  return (
    <section className="min-w-0 space-y-5">
      <h2 className="text-xl font-semibold">{t(pack ? "edit" : "create")}</h2>
      <Grid className="grid gap-4 sm:grid-cols-2">
        <TextInput label={t("name")} value={draft.title} onChange={(title) => change({ ...draft, title })} />
        <TextInput
          label={t("subject")}
          value={draft.subject}
          onChange={(subject) => change({ ...draft, subject })}
        />
        <TextInput
          label={t("topics")}
          value={draft.topics.join(", ")}
          onChange={(value) =>
            change({
              ...draft,
              topics: value
                .split(",")
                .map((v) => v.trim())
                .filter(Boolean),
            })
          }
        />
        <TextInput
          label={t("publicAlias")}
          value={draft.publicAlias}
          onChange={(publicAlias) => change({ ...draft, publicAlias })}
        />
      </Grid>
      <TextArea
        label={t("description")}
        value={draft.description}
        onChange={(description) => change({ ...draft, description })}
        rows={3}
      />
      <p className="text-sm text-fg-muted">{t("compositionNote")}</p>
      <PackResourceManager area={area} />
      <TextInput label={t("findContent")} value={search} onChange={setSearch} />
      <ul className="max-h-80 min-w-0 divide-y divide-border overflow-y-auto rounded-control border border-border px-3">
        {candidates.map((c) => (
          <li key={c.key} className="py-3">
            <CheckboxInput
              label={`${c.title} · ${t("version", { number: c.version })}`}
              value={draft.items.some((i) => packItemKey(i) === c.key)}
              onChange={(value) =>
                change({
                  ...draft,
                  items: value
                    ? [...draft.items, c.item]
                    : draft.items.filter((i) => packItemKey(i) !== c.key),
                })
              }
            />
            <p className="mt-1 text-xs text-fg-muted">{t(`itemKinds.${c.item.kind}`)}</p>
          </li>
        ))}
      </ul>
      <p className="text-sm">{t("selected", { count: draft.items.length })}</p>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {t(`errors.${error}`)}
        </p>
      ) : null}
      {saved ? (
        <p role="status" className="text-sm text-success">
          {t("draftSaved")}
        </p>
      ) : null}
      <footer className="flex flex-wrap gap-2">
        <Button
          variant="primary"
          label={t("save")}
          isDisabled={busy || !draft.items.length}
          onClick={async () => {
            setBusy(true);
            const result = await packs.run(
              { kind: A.SAVE, packId: pack?.id ?? null, expectedRevision, draft },
              packs.generation(area),
              area,
            );
            setBusy(false);
            if (result.ok) {
              setSaved(true);
              navigation?.markDirty(navigationKey, false);
              onClose();
            } else setError(result.error);
          }}
        />
        <Button
          variant="secondary"
          label={t("back")}
          isDisabled={busy}
          onClick={() => {
            if (saved || JSON.stringify(draft) === JSON.stringify(initialDraft)) onClose();
            else setDiscarding(true);
          }}
        />
      </footer>
      <Dialog isOpen={discarding} purpose="form" onOpenChange={setDiscarding}>
        <DialogHeader title={t("discardTitle")} />
        <Stack className="space-y-4 p-4">
          <p>{t("discardNote")}</p>
          <HStack className="flex flex-wrap gap-2">
            <Button variant="secondary" label={t("stay")} onClick={() => setDiscarding(false)} />
            <Button
              variant="destructive"
              label={t("discard")}
              onClick={() => {
                navigation?.markDirty(navigationKey, false);
                onClose();
              }}
            />
          </HStack>
        </Stack>
      </Dialog>
    </section>
  );
}
