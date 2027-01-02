"use client";

import { useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { fieldError } from "@/shared/lib/formStatus";

const HTTPS_PREFIX = "https://";

export function SeoShareImage({
  value,
  error,
  onChange,
}: {
  value: string;
  error: string | undefined;
  onChange: (value: string) => void;
}) {
  const t = useTranslations("adminAccess.seo");
  const url = value.trim();
  const [failed, setFailed] = useState("");
  return (
    <div className="flex min-w-0 flex-col items-start gap-3">
      <TextInput
        type="url"
        label={t("shareImage")}
        isLabelHidden
        placeholder={`${HTTPS_PREFIX}…`}
        width="100%"
        value={value}
        onChange={onChange}
        status={fieldError(error)}
      />
      {url.startsWith(HTTPS_PREFIX) ? (
        failed === url ? (
          // The page's content policy blocks pictures from other sites, so the link is the way to check.
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm text-fg-muted">{t("previewFailed")}</p>
            <Button
              size="sm"
              variant="ghost"
              label={t("openImage")}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
            />
          </div>
        ) : (
          <Image
            src={url}
            alt={t("previewAlt")}
            width={240}
            height={126}
            unoptimized
            onError={() => setFailed(url)}
            className="aspect-[1200/630] w-60 rounded-control border border-border object-cover"
          />
        )
      ) : null}
    </div>
  );
}
