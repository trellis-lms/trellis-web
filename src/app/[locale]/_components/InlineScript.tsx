"use client";

/**
 * A script that runs while the server's HTML is parsed. When React renders it again in the browser
 * (a locale change rebuilds the root layout) it could not run anyway, and React warns unless it is
 * marked as data. Pattern from the Next.js guide "preventing flash before hydration".
 */
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
