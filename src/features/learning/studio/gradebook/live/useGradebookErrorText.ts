"use client";
import { useTranslations } from "next-intl";
import { GRADEBOOK_ERROR_MESSAGES } from "@/entities/gradebook/gradebook.constants";
import { getApiErrorMessage } from "@/shared/api/errors";

export function useGradebookErrorText() {
  const t = useTranslations();
  return (error: unknown) => getApiErrorMessage(error, t, { codeMessages: GRADEBOOK_ERROR_MESSAGES });
}
