"use client";

import { useEffect } from "react";
import { setTrailName } from "./trailName.store";

/** Names the open page in the top bar's trail. Renders nothing; render it only once the name is known. */
export function TrailName({ name }: { name: string }) {
  useEffect(() => setTrailName(name), [name]);
  return null;
}
