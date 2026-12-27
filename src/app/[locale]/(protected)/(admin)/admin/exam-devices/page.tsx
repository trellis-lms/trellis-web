import { AdminExamDevicesPage } from "@/features/admin/examDevices/AdminExamDevicesPage";
import { createLocalizedMetadata } from "@/i18n/metadata";

export const generateMetadata = createLocalizedMetadata("examRounds.devices.title");

export default function Page() {
  return <AdminExamDevicesPage />;
}
