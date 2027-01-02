import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";
import { Mail } from "@/ui/icons/lucide";
import type { SiteContact } from "./site.contact";

/** The buttons of a closing banner: how to reach whoever runs the site, else the way home. */
export function ContactActions({ contact }: { contact?: SiteContact }) {
  const t = useTranslations("marketing.about");
  if (!contact) {
    return <Button size="lg" variant="secondary" href={SITE_ROUTES.home} label={t("seeProduct")} />;
  }
  return (
    <>
      {contact.email ? (
        <Button
          size="lg"
          variant="secondary"
          href={`mailto:${contact.email}`}
          icon={<Icon icon={Mail} size="sm" />}
          label={t("contact.sendEmail")}
        />
      ) : null}
      {contact.url ? (
        <Button size="lg" variant="secondary" href={contact.url} label={t("contact.contactPage")} />
      ) : null}
    </>
  );
}
