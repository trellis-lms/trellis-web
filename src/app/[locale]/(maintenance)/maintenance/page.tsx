import { notFound } from "next/navigation";
import { mockedDomains, MOCK_DOMAIN } from "@/mocks/domains";
import { MaintenancePage } from "@/features/maintenance/pages/MaintenancePage";
export default function MaintenanceRoute() {
  if (!mockedDomains().has(MOCK_DOMAIN.AUTH)) notFound();
  return <MaintenancePage />;
}
