"use client";

import { useApiErrorHandler, type ApiErrorMessageOptions } from "@/shared/api/errors";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";

type MutationFeedbackOptions<TData> = {
  /** Shown as a toast when the mutation succeeds; a function may use the response. */
  success?: string | ((data: TData) => string);
  /** Per-code and fallback messages for the failure toast. */
  error?: ApiErrorMessageOptions;
  /** Full control of the failure text, for an entity that maps errors to its own keys. */
  errorMessage?: (cause: unknown) => string;
};

/**
 * Action feedback is a toast, never inline text: success and failure of a save, a grant or a
 * suspension all go through here, so the position and wording rules live in one place. Spread the
 * result into the mutation's options (`mutate(vars, feedback)`) or call it from your own handlers.
 * Field validation stays inline at the field.
 */
export function useMutationFeedback<TData = unknown>({
  success,
  error,
  errorMessage,
}: MutationFeedbackOptions<TData> = {}): {
  onSuccess: (data: TData) => void;
  onError: (cause: unknown) => void;
} {
  const showToast = useAppToast();
  const handleApiError = useApiErrorHandler();
  return {
    onSuccess: (data) => {
      const body = typeof success === "function" ? success(data) : success;
      if (body) showToast({ body });
    },
    onError: (cause) => {
      if (errorMessage) showToast({ body: errorMessage(cause), tone: TOAST_TONES.ERROR });
      else handleApiError(cause, error);
    },
  };
}
