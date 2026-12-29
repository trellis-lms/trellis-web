/**
 * Who runs this deployment, printed on the privacy and terms pages. Facts of the deployment, so they
 * come from the build and have no default: a release build is refused without them
 * (shared/lib/releaseOrigins.ts), and a local build shows a marked placeholder.
 */
// Literal env names required: Next inlines NEXT_PUBLIC_ values only where written out in full.
export const OPERATOR = {
  name: process.env.NEXT_PUBLIC_OPERATOR_NAME?.trim() ?? "",
  contact: process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() ?? "",
} as const;
