import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/ui/lib/cn";

/** An inline text link of the authentication screens ("Forgot password?", "Create an account"). */
export function AuthLink({
  href,
  children,
  className,
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "rounded-control font-medium text-fg-brand underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        className,
      )}
    >
      {children}
    </Link>
  );
}
