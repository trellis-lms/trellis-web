import {
  MATERIAL_SCANS,
  MATERIAL_LICENSES,
  MATERIAL_MAX_BYTES,
  MATERIAL_PDF_MIME,
} from "./material.constants";
import type { LearningDocument } from "./material.types";
export function documentEligible(document: LearningDocument): boolean {
  return (
    document.scan === MATERIAL_SCANS.CLEAN &&
    document.license === MATERIAL_LICENSES.PERMITTED &&
    document.mime === MATERIAL_PDF_MIME &&
    document.sizeBytes > 0 &&
    document.sizeBytes <= MATERIAL_MAX_BYTES
  );
}
