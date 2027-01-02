"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { SEO_ATTRIBUTES, SEO_FIELDS, SEO_LIMITS } from "@/entities/seo/seo.constants";
import type { SeoAttribute } from "@/entities/seo/seo.types";
import { fieldError } from "@/shared/lib/formStatus";
import type { TagRow } from "./seoForm.utils";

const ATTRIBUTE_OPTIONS = Object.values(SEO_ATTRIBUTES).map((value) => ({
  value,
  label: value.toLowerCase(),
}));

export function SeoExtraTags({
  rows,
  errorOf,
  onChange,
}: {
  rows: TagRow[];
  errorOf: (field: string) => string | undefined;
  onChange: (rows: TagRow[], field?: string) => void;
}) {
  const t = useTranslations("adminAccess.seo");
  const patch = (id: number, next: Partial<TagRow>, field?: string) =>
    onChange(
      rows.map((row) => (row.id === id ? { ...row, ...next } : row)),
      field ?? SEO_FIELDS.TAGS,
    );
  const listError = errorOf(SEO_FIELDS.TAGS);
  return (
    <div className="flex min-w-0 flex-col items-start gap-3">
      {rows.length ? (
        <ul className="flex w-full flex-col gap-3">
          {rows.map((row, index) => {
            const keyField = `${SEO_FIELDS.TAGS}[${index}].key`;
            const contentField = `${SEO_FIELDS.TAGS}[${index}].content`;
            const position = index + 1;
            return (
              <li
                key={row.id}
                className="grid min-w-0 items-start gap-2 rounded-control border border-border p-2 sm:grid-cols-[8rem_minmax(0,2fr)_minmax(0,3fr)_auto]"
              >
                <Selector
                  label={t("attribute", { position })}
                  isLabelHidden
                  width="100%"
                  options={ATTRIBUTE_OPTIONS}
                  value={row.attribute}
                  onChange={(value: string) => patch(row.id, { attribute: value as SeoAttribute })}
                />
                <TextInput
                  label={t("key", { position })}
                  isLabelHidden
                  placeholder={t("keyPlaceholder")}
                  width="100%"
                  value={row.key}
                  onChange={(key) => patch(row.id, { key }, keyField)}
                  status={fieldError(errorOf(keyField))}
                />
                <TextInput
                  label={t("content", { position })}
                  isLabelHidden
                  placeholder={t("contentPlaceholder")}
                  width="100%"
                  value={row.content}
                  onChange={(content) => patch(row.id, { content }, contentField)}
                  status={fieldError(errorOf(contentField))}
                />
                <Button
                  variant="ghost"
                  label={t("removeTag", { position })}
                  onClick={() => onChange(rows.filter((other) => other.id !== row.id))}
                >
                  {t("remove")}
                </Button>
              </li>
            );
          })}
        </ul>
      ) : null}
      {listError ? <p className="text-sm text-danger">{listError}</p> : null}
      <Button
        size="sm"
        variant="secondary"
        label={t("addTag")}
        isDisabled={rows.length >= SEO_LIMITS.TAGS}
        onClick={() =>
          onChange([
            ...rows,
            {
              id: Math.max(-1, ...rows.map((row) => row.id)) + 1,
              attribute: SEO_ATTRIBUTES.NAME,
              key: "",
              content: "",
            },
          ])
        }
      />
    </div>
  );
}
