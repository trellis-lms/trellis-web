"use client";

import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { STUDY_LANGUAGES } from "@/entities/learning/videoStudy/videoStudy.constants";
import { readVideoLink } from "@/features/video-study/shared/readVideoLink";
import { useRouter } from "@/i18n/navigation";
import { MEDIA_QUERIES } from "@/shared/constants/media.constants";
import { AUTH_ROUTES } from "@/shared/constants/routes/auth.routes";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
import { useMediaQuery } from "@/shared/hooks/useMediaQuery";
import { fieldError } from "@/shared/lib/formStatus";
import { Link2 } from "@/ui/icons/lucide";
import { VideoFirstButton } from "../components/VideoFirstButton";
import { useIsVideoStudyOffered } from "../hooks/useIsVideoStudyOffered";

// Only a phone has the bar.
const PhoneDock = dynamic(() => import("../components/PhoneDock").then((module) => module.PhoneDock), {
  ssr: false,
});

/**
 * The phone page's heading and its one action: paste a link and go on to study it. A bar with the
 * same way in comes up from the bottom once the field has been scrolled past.
 */
export function PhoneStart() {
  const t = useTranslations("home.phone");
  const tHero = useTranslations("home.hero");
  const tError = useTranslations("videoStudy.errors");
  const router = useRouter();
  const isOffered = useIsVideoStudyOffered();
  const formRef = useRef<HTMLFormElement>(null);
  const [link, setLink] = useState("");
  const [error, setError] = useState<string>();
  const isPhone = useMediaQuery(MEDIA_QUERIES.PHONE);

  const submit = () => {
    const result = readVideoLink(link);
    if (result.error) {
      setError(tError(result.error));
      return;
    }
    // Signed out, the proxy sends this through sign-in and back, the video still in the address.
    router.push(VIDEO_STUDY_ROUTES.libraryWith(result.videoId));
  };

  return (
    <div className="bg-surface px-5 pt-7 pb-10">
      <h1 className="text-4xl leading-tight font-bold tracking-tight text-balance text-fg">
        {tHero("title")}
      </h1>
      {isOffered ? (
        <>
          <p className="mt-3 text-base leading-relaxed text-fg-muted">
            {t("lead", { count: STUDY_LANGUAGES.length })}
          </p>
          <form
            ref={formRef}
            noValidate
            className="mt-5 grid gap-3 [&_button]:min-h-13 [&_button]:w-full [&_input]:min-h-11"
            onSubmit={(event) => {
              event.preventDefault();
              submit();
            }}
          >
            <TextInput
              label={t("linkLabel")}
              isLabelHidden
              size="lg"
              value={link}
              onChange={(value) => {
                setLink(value);
                setError(undefined);
              }}
              placeholder={t("linkPlaceholder")}
              startIcon={Link2}
              status={fieldError(error)}
              width="100%"
              autoComplete="off"
              hasSpellCheck={false}
            />
            <Button variant="primary" size="lg" type="submit" label={t("submit")} />
          </form>
          {isPhone ? <PhoneDock target={formRef} label={t("dock")} /> : null}
        </>
      ) : (
        <div className="mt-5 grid [&_a]:min-h-12 [&_a]:justify-center">
          <VideoFirstButton
            variant="primary"
            size="lg"
            video={{ href: VIDEO_STUDY_ROUTES.library, label: tHero("ctaVideo") }}
            fallback={{ href: AUTH_ROUTES.register, label: tHero("ctaRegister") }}
          />
        </div>
      )}
    </div>
  );
}
