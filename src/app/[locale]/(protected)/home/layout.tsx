import type { ReactNode } from "react";
import { AppHeader } from "@/app/[locale]/_components/AppHeader";
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <>
      <AppHeader />
      {children}
    </>
  );
}
