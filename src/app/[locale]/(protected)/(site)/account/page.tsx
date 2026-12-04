import { createLocalizedMetadata } from "@/i18n/metadata";
import { mockedDomains, MOCK_DOMAIN } from "@/mocks/domains";
import { AccountPanel } from "@/features/auth/forms/AccountPanel";

export const generateMetadata = createLocalizedMetadata("account.title");

export default function AccountPage() {
  return <AccountPanel isPreview={mockedDomains().has(MOCK_DOMAIN.AUTH)} />;
}
