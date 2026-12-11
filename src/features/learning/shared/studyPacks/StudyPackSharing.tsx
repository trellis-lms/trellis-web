"use client";
import { HStack } from "@astryxdesign/core/Stack";
import { useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { useStudyPacks } from "./StudyPackContext";
import { StudyPackViewer } from "./StudyPackViewer";
import {
  PACK_ACTIONS as A,
  PACK_LICENSES,
  PACK_IDS,
  PACK_ERRORS,
} from "@/entities/learning/studyPacks/studyPack.constants";
import type { StudyPack, PackError, PackLicense } from "@/entities/learning/studyPacks/studyPack.types";
import type { ContentArea } from "@/entities/instructor/questions/questionBank.types";
import { STUDY_PACK_ROUTES } from "@/shared/constants/routes/studyPack.routes";
import { randomId } from "@/shared/lib/id";
export function StudyPackSharing({ pack, area }: { pack: StudyPack; area: ContentArea }) {
  const packs = useStudyPacks(),
    t = useTranslations("studyPacks"),
    locale = useLocale();
  const [version, setVersion] = useState(pack.versions.at(-1)?.id ?? ""),
    [copy, setCopy] = useState(false),
    [license, setLicense] = useState<PackLicense>(PACK_LICENSES.OWNED),
    [rights, setRights] = useState(false),
    [error, setError] = useState<PackError | null>(null),
    [guestToken, setGuestToken] = useState<string | null>(null);
  return (
    <details className="min-w-0 space-y-3 border-t border-border pt-3">
      <summary className="cursor-pointer text-sm font-medium">{t("sharing")}</summary>
      <p className="text-xs text-fg-muted">{t("shareNote")}</p>
      <Selector
        label={t("publishedVersion")}
        value={version}
        onChange={setVersion}
        options={pack.versions.map((v) => ({ value: v.id, label: t("version", { number: v.number }) }))}
      />
      <Selector
        label={t("license")}
        value={license}
        onChange={(value) => {
          const next = Object.values(PACK_LICENSES).find((v) => v === value);
          if (next) setLicense(next);
        }}
        options={Object.values(PACK_LICENSES).map((value) => ({ value, label: t(`licenses.${value}`) }))}
      />
      <CheckboxInput label={t("allowCopy")} value={copy} onChange={setCopy} />
      <CheckboxInput label={t("rights")} value={rights} onChange={setRights} />
      <Button
        variant="secondary"
        label={t("createLink")}
        isDisabled={!version || !rights || pack.archived}
        onClick={async () => {
          const result = await packs.run(
            {
              kind: A.SHARE,
              packId: pack.id,
              expectedRevision: pack.revision,
              revisionId: version,
              token: randomId(PACK_IDS.TOKEN),
              allowCopy: copy,
              license,
              rightsConfirmed: rights,
            },
            packs.generation(area),
            area,
          );
          if (!result.ok) setError(result.error);
        }}
      />
      <ul className="space-y-4">
        {packs.shares(pack.id, area).map((share) => (
          <li key={share.id} className="space-y-2 rounded-control border border-border p-3">
            <TextInput
              label={t("shareLink")}
              value={`/${locale}${STUDY_PACK_ROUTES.shared(share.token)}`}
              isReadOnly
            />
            <p className="text-xs text-fg-muted">
              {t(share.revoked ? "revoked" : share.allowCopy ? "copyAllowed" : "viewOnly")}
            </p>
            <HStack className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="secondary"
                label={t("previewGuest")}
                isDisabled={share.revoked}
                onClick={() => setGuestToken(share.token)}
              />
              <Button
                size="sm"
                variant="ghost"
                label={t("copyLink")}
                isDisabled={share.revoked}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(
                      `${window.location.origin}/${locale}${STUDY_PACK_ROUTES.shared(share.token)}`,
                    );
                  } catch {
                    setError(PACK_ERRORS.STORAGE);
                  }
                }}
              />
              <Button
                size="sm"
                variant="destructive"
                label={t("revoke")}
                isDisabled={share.revoked}
                onClick={async () => {
                  const result = await packs.run(
                    { kind: A.REVOKE, shareId: share.id, expectedRevision: pack.revision },
                    packs.generation(area),
                    area,
                  );
                  if (!result.ok) setError(result.error);
                }}
              />
            </HStack>
          </li>
        ))}
      </ul>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {t(`errors.${error}`)}
        </p>
      ) : null}
      {guestToken ? (
        <Dialog
          isOpen
          purpose="form"
          onOpenChange={(open) => {
            if (!open) setGuestToken(null);
          }}
        >
          <DialogHeader title={t("previewGuest")} />
          <section className="min-w-0 p-4">
            <StudyPackViewer token={guestToken} guest area={area} />
            <Button
              className="mt-4"
              variant="secondary"
              label={t("close")}
              onClick={() => setGuestToken(null)}
            />
          </section>
        </Dialog>
      ) : null}
    </details>
  );
}
