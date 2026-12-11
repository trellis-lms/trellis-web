import type { ReactNode } from "react";

export type AuthScreenProps = {
  title: string;
  description: string;
  children: ReactNode;
  /** The way to the neighbouring screen ("No account yet? Create one"). */
  footer?: ReactNode;
};

/** One authentication screen inside `AuthLayout`: heading, the form, then the way to the next screen. */
export function AuthScreen({ title, description, children, footer }: AuthScreenProps) {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold text-fg">{title}</h1>
        <p className="text-sm text-fg-muted">{description}</p>
      </div>
      {children}
      {footer ? <p className="text-center text-sm text-fg-muted">{footer}</p> : null}
    </div>
  );
}
