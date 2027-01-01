import { useQuery } from "@tanstack/react-query";
import { wordMeaningApi, type WordMeaningBody } from "./wordMeaning.api";

export const wordMeaningKeys = {
  all: ["wordMeaning"] as const,
  of: (body: WordMeaningBody) => [...wordMeaningKeys.all, body] as const,
};

/**
 * What a tapped word means. Asked only while its popup is open, and never again for the same word in
 * the same line: a lookup may cost a provider call. Retrying is the learner's press. An answer still
 * without a pronunciation is asked again at the next press; the backend decides when that is paid for.
 */
export function useWordMeaning(body: WordMeaningBody, isEnabled: boolean) {
  return useQuery({
    queryKey: wordMeaningKeys.of(body),
    queryFn: ({ signal }) => wordMeaningApi.lookUp(body, signal),
    enabled: isEnabled,
    staleTime: (query) => (query.state.data?.pronunciation === "" ? 0 : Number.POSITIVE_INFINITY),
    retry: false,
  });
}
