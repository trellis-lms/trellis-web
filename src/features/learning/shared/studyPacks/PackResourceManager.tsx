"use client";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack } from "@astryxdesign/core/Stack";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { FileInput } from "@astryxdesign/core/FileInput";
import { Selector } from "@astryxdesign/core/Selector";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Button } from "@astryxdesign/core/Button";
import { useStudyPacks } from "./StudyPackContext";
import {
  PACK_RESOURCE_KINDS as K,
  PACK_RESOURCE_ACTIONS as A,
  PACK_LICENSES,
  PACK_LIMITS as L,
  PACK_ERRORS,
} from "@/entities/learning/studyPacks/studyPack.constants";
import type { ContentArea } from "@/entities/instructor/questions/questionBank.types";
import type { PackError } from "@/entities/learning/studyPacks/studyPack.types";
import { unsupportedTextControls } from "@/entities/learning/contentImport/contentImport.parser";
const FILE_ACCEPT = ".txt,.md,text/plain,text/markdown";
export function PackResourceManager({ area }: { area: ContentArea }) {
  const t = useTranslations("studyPacks"),
    packs = useStudyPacks();
  const [name, setName] = useState(""),
    [body, setBody] = useState(""),
    [url, setUrl] = useState(""),
    [kind, setKind] = useState<(typeof K)[keyof typeof K]>(K.NOTE),
    [license, setLicense] = useState<(typeof PACK_LICENSES)[keyof typeof PACK_LICENSES]>(PACK_LICENSES.OWNED),
    [copy, setCopy] = useState(false),
    [rights, setRights] = useState(false),
    [file, setFile] = useState<File | null>(null),
    [error, setError] = useState<PackError | null>(null),
    [done, setDone] = useState(false),
    [busy, setBusy] = useState(false);
  const resources = packs.resources(area);
  const [editing, setEditing] = useState<{ id: string; revision: number } | null>(null);
  const readSequence = useRef(0);
  useEffect(
    () => () => {
      readSequence.current += 1;
    },
    [],
  );
  async function save() {
    if (busy) return;
    setBusy(true);
    setDone(false);
    setError(null);
    const generation = packs.generation(area),
      content = kind === K.LINK ? url : body;
    try {
      const checksum = await packs.checksum(content);
      const result = await packs.resource(
        {
          kind: A.SAVE,
          resourceId: editing?.id ?? null,
          expectedRevision: editing?.revision ?? 0,
          name,
          resource: {
            kind,
            body: kind === K.LINK ? "" : body,
            url: kind === K.LINK ? url : "",
            checksum,
            sizeBytes: new TextEncoder().encode(content).byteLength,
            license,
            allowCopy: copy,
          },
          rightsConfirmed: rights,
        },
        generation,
        area,
      );
      if (result.ok) {
        setDone(true);
        setEditing(null);
        setBody("");
        setName("");
        setUrl("");
        setRights(false);
        setFile(null);
      } else setError(result.error);
    } catch {
      setError(PACK_ERRORS.FILE);
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className="min-w-0 space-y-4 rounded-card border border-border bg-surface p-4">
      <summary className="cursor-pointer font-semibold">{t("resources")}</summary>
      <p className="text-sm text-fg-muted">{t("resourceNote")}</p>
      <fieldset disabled={busy} className="min-w-0 space-y-3">
        <Grid className="grid gap-3 sm:grid-cols-2">
          <TextInput label={t("resourceName")} value={name} onChange={setName} />
          <Selector
            isDisabled={busy}
            label={t("resourceKind")}
            value={kind}
            onChange={(v) => {
              const next = Object.values(K).find((k) => k === v);
              if (next) setKind(next);
            }}
            options={Object.values(K).map((value) => ({ value, label: t(value) }))}
          />
        </Grid>
        {kind === K.LINK ? (
          <TextInput label={t("resourceUrl")} value={url} onChange={setUrl} />
        ) : (
          <>
            {kind === K.DOCUMENT ? (
              <FileInput
                isDisabled={busy}
                label={t("resourceFile")}
                accept={FILE_ACCEPT}
                value={file}
                onChange={async (value) => {
                  const next = Array.isArray(value) ? value[0] : value;
                  const sequence = ++readSequence.current,
                    generation = packs.generation(area);
                  setFile(next ?? null);
                  setBody("");
                  if (!next) return;
                  if (next.size > L.RESOURCE_BYTES || !/\.(txt|md)$/i.test(next.name)) {
                    setError(PACK_ERRORS.FILE);
                    return;
                  }
                  setBusy(true);
                  try {
                    const text = new TextDecoder(undefined, { fatal: true }).decode(await next.arrayBuffer());
                    if (readSequence.current !== sequence) return;
                    if (packs.generation(area) !== generation) {
                      setError(PACK_ERRORS.STALE);
                      return;
                    }
                    if (unsupportedTextControls(text)) {
                      setError(PACK_ERRORS.FILE);
                      return;
                    }
                    setBody(text);
                    setName(next.name);
                    setError(null);
                  } catch {
                    if (readSequence.current === sequence) setError(PACK_ERRORS.FILE);
                  } finally {
                    if (readSequence.current === sequence) setBusy(false);
                  }
                }}
              />
            ) : null}
            <TextArea label={t("resourceBody")} value={body} onChange={setBody} rows={5} />
          </>
        )}
        <Selector
          isDisabled={busy}
          label={t("license")}
          value={license}
          onChange={(v) => {
            const next = Object.values(PACK_LICENSES).find((l) => l === v);
            if (next) setLicense(next);
          }}
          options={Object.values(PACK_LICENSES).map((value) => ({ value, label: t(`licenses.${value}`) }))}
        />
        <CheckboxInput label={t("resourceCopy")} value={copy} onChange={setCopy} />
        <CheckboxInput label={t("rights")} value={rights} onChange={setRights} />
        <Button
          variant="primary"
          label={t("saveResource")}
          isDisabled={busy || !rights || !name.trim() || !(kind === K.LINK ? url.trim() : body.trim())}
          onClick={() => {
            void save();
          }}
        />
      </fieldset>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {t(`errors.${error}`)}
        </p>
      ) : null}
      {done ? (
        <p role="status" className="text-sm text-success">
          {t("resourceSaved")}
        </p>
      ) : null}
      <ul className="divide-y divide-border">
        {resources.map((resource) => (
          <li key={resource.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <p className="min-w-0 text-sm break-words">
              {resource.fileName} · {t("version", { number: resource.version })} ·{" "}
              {t(resource.context?.withdrawn ? "unavailable" : "available")}
            </p>
            <HStack className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="secondary"
                label={t("editResource")}
                isDisabled={busy || resource.context?.withdrawn}
                onClick={() => {
                  const v = resource.context?.versions.at(-1);
                  if (!v) return;
                  setEditing({ id: resource.id, revision: resource.revision });
                  setName(v.name ?? resource.fileName);
                  setBody(v.body);
                  setUrl(v.url);
                  setKind(v.kind);
                  setLicense(v.license);
                  setCopy(v.allowCopy);
                  setRights(false);
                  setError(null);
                  setDone(false);
                }}
              />
              <Button
                size="sm"
                variant="secondary"
                isDisabled={busy}
                label={t(resource.context?.withdrawn ? "restore" : "withdraw")}
                onClick={async () => {
                  const v = resource.context?.versions.at(-1);
                  if (!v) return;
                  const result = await packs.resource(
                    {
                      kind: resource.context?.withdrawn ? A.RESTORE : A.WITHDRAW,
                      resourceId: resource.id,
                      expectedRevision: resource.revision,
                      name: resource.fileName,
                      resource: v,
                      rightsConfirmed: true,
                    },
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
    </details>
  );
}
