import { AdminSignInPage } from "@/features/admin/signIn/AdminSignInPage";
import { createLocalizedMetadata } from "@/i18n/metadata";

export const generateMetadata = createLocalizedMetadata("adminAccess.authMethods.title");

export default function AdminSignInRoute() {
  return <AdminSignInPage />;
}
