import type { ReactNode } from "react";
import { AuthLayout } from "@/features/auth/layout/AuthLayout";
import { LocaleSwitcher } from "../_components/LocaleSwitcher";
import { MockUserSwitcherSlot } from "../_components/MockUserSwitcherSlot";
import { ThemeToggle } from "../_components/ThemeToggle";

/**
 * Sign-in, registration and recovery: their own full-page layout, without the public site's
 * header and footer, so nothing competes with the form. The app chrome passes in only the two
 * controls a visitor may still need here.
 */
export default function AuthRouteLayout({ children }: { children: ReactNode }) {
  return (
    <AuthLayout
      controls={
        <>
          <MockUserSwitcherSlot className="hidden sm:block" />
          <LocaleSwitcher />
          <ThemeToggle />
        </>
      }
    >
      {children}
    </AuthLayout>
  );
}
