"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { TextArea } from "@astryxdesign/core/TextArea";
import {
  TRANSLATION_PREVIEW,
  TRANSLATION_PROVIDER_NAMES,
  TRANSLATION_TEST_OUTCOMES,
} from "@/entities/adminTranslation/translationProviders.constants";
import { usePreviewTranslation } from "@/entities/adminTranslation/translationProviders.queries";
import type { TranslationProviderSetting } from "@/entities/adminTranslation/translationProviders.types";
import {
  translationPreviewLines,
  translationTestErrorKey,
} from "@/entities/adminTranslation/translationProviders.utils";
import { formatNumber } from "@/shared/lib/format";

export type TranslationPreviewCardProps = {
  /** The providers that hold a key, with the model each is set to. */
  providers: readonly TranslationProviderSetting[];
};

/** Translates a few pasted lines with one provider; nothing is kept for learners. */
export function TranslationPreviewCard({ providers }: TranslationPreviewCardProps) {
  const t = useTranslations("adminTranslation.preview");
  const outcomes = useTranslations("adminTranslation.provider");
  const locale = useLocale();
  const preview = usePreviewTranslation();
  const [chosen, setChosen] = useState("");
  const [text, setText] = useState("");
  const [source, setSource] = useState<string>(TRANSLATION_PREVIEW.SOURCE);
  const [target, setTarget] = useState<string>(TRANSLATION_PREVIEW.TARGET);
  const provider = providers.find((item) => item.id === chosen) ?? providers[0];
  const names = new Intl.DisplayNames([locale], { type: "language" });
  const languages = TRANSLATION_PREVIEW.LANGUAGES.map((value) => ({
    value,
    label: names.of(value) ?? value,
  }));
  const lines = translationPreviewLines(text);
  // Counted as the server does: the characters of the lines, without the breaks between them.
  const isTooLong =
    lines.length > TRANSLATION_PREVIEW.MAX_LINES ||
    lines.reduce((total, line) => total + line.length, 0) > TRANSLATION_PREVIEW.MAX_CHARACTERS;
  const limits = { lines: TRANSLATION_PREVIEW.MAX_LINES, chars: TRANSLATION_PREVIEW.MAX_CHARACTERS };
  const result = preview.data;
  const tooLongMessage = isTooLong ? outcomes("testErrors.tooLong", limits) : undefined;

  return (
    <section aria-labelledby="translation-preview" className="flex min-w-0 flex-col gap-4">
      <div>
        <h2 id="translation-preview" className="text-lg font-semibold">
          {t("title")}
        </h2>
        <p className="mt-1 text-sm text-fg-muted">{t("hint")}</p>
      </div>
      {provider ? (
        <div className="flex min-w-0 flex-col items-start gap-3">
          <div className="grid w-full min-w-0 gap-3 sm:grid-cols-3">
            <Selector
              label={t("provider")}
              value={provider.id}
              options={providers.map((item) => ({
                value: item.id,
                label: TRANSLATION_PROVIDER_NAMES[item.id],
              }))}
              onChange={setChosen}
            />
            <Selector label={t("source")} value={source} options={languages} onChange={setSource} />
            <Selector label={t("target")} value={target} options={languages} onChange={setTarget} />
          </div>
          <div className="w-full">
            <TextArea
              label={t("text")}
              description={t("textHint", limits)}
              value={text}
              onChange={setText}
              rows={4}
            />
          </div>
          {tooLongMessage ? (
            <p role="alert" className="text-sm text-danger">
              {tooLongMessage}
            </p>
          ) : null}
          <Button
            size="sm"
            variant="secondary"
            label={t("run")}
            isLoading={preview.isPending}
            isDisabled={!lines.length || isTooLong || source === target}
            onClick={() =>
              preview.mutate({
                provider: provider.id,
                model: provider.model,
                sourceLanguage: source,
                targetLanguage: target,
                text,
              })
            }
          />
          <div aria-live="polite" className="flex w-full min-w-0 flex-col gap-2 text-sm">
            {preview.isError ? (
              <p className="text-danger">
                {outcomes(`testErrors.${translationTestErrorKey(preview.error)}`, limits)}
              </p>
            ) : null}
            {result && !preview.isError ? (
              <>
                {result.outcome === TRANSLATION_TEST_OUTCOMES.OK ? (
                  <ol className="divide-y divide-border rounded-card border border-border px-3">
                    {result.lines.map((line, index) => (
                      <li key={index} className="py-2 wrap-break-word">
                        {line}
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="text-danger">{outcomes(`outcomes.${result.outcome}`)}</p>
                )}
                <p className="text-xs text-fg-muted">
                  {t("cost", {
                    characters: formatNumber(result.characters, locale),
                    millis: formatNumber(result.millis, locale),
                  })}
                </p>
              </>
            ) : null}
          </div>
        </div>
      ) : (
        <p className="text-sm text-fg-muted">{t("noProvider")}</p>
      )}
    </section>
  );
}
