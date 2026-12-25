"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { examAttemptKeys } from "@/entities/examAttempts/examAttempts.queries";
import { examRoundsKeys } from "@/entities/examRounds/examRounds.queries";
import { examLinksApi } from "./examLinks.api";
import type { GuestDetails, RoundLink } from "./examLinks.types";

export const examLinkKeys = {
  all: ["exam-links"] as const,
  ofRound: (roundId: string) => [...examLinkKeys.all, "round", roundId] as const,
  link: (code: string) => [...examLinkKeys.all, "link", code] as const,
  guest: (code: string) => [...examLinkKeys.all, "guest", code] as const,
};

export function useRoundLink(roundId: string) {
  return useQuery({
    queryKey: examLinkKeys.ofRound(roundId),
    queryFn: ({ signal }) => examLinksApi.roundLink(roundId, signal),
  });
}

/** The answer is the link as it now is, so the dialog shows it without asking again. */
function useRoundLinkMutation<Input extends { roundId: string }>(
  mutationFn: (input: Input) => Promise<RoundLink>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (link, { roundId }) => queryClient.setQueryData(examLinkKeys.ofRound(roundId), link),
    onError: (_error, { roundId }) =>
      queryClient.invalidateQueries({ queryKey: examLinkKeys.ofRound(roundId) }),
  });
}
export const useSwitchRoundLink = () =>
  useRoundLinkMutation((input: { roundId: string; enabled: boolean }) =>
    examLinksApi.switchLink(input.roundId, input.enabled),
  );
export const useReplaceRoundLink = () =>
  useRoundLinkMutation((input: { roundId: string; key: string }) =>
    examLinksApi.replaceLink(input.roundId, input.key),
  );

/** What a signed-in person finds behind a link; the teacher may have closed it since the last look. */
export function useExamLink(code: string, { enabled }: { enabled: boolean }) {
  return useQuery({
    enabled,
    queryKey: examLinkKeys.link(code),
    queryFn: ({ signal }) => examLinksApi.link(code, signal),
    refetchOnMount: "always",
  });
}

/** Starting gives the person a seat, so their assignments change with the link. */
export function useStartLinkAttempt() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { code: string; key: string }) => examLinksApi.start(input.code, input.key),
    onSuccess: (view) => queryClient.setQueryData(examAttemptKeys.detail(view.id), view),
    onSettled: (_view, _error, { code }) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: examLinkKeys.link(code) }),
        queryClient.invalidateQueries({ queryKey: examRoundsKeys.all }),
      ]),
  });
}

/** What this browser finds behind a link without signing in: its guest's papers, when it has one. */
export function useGuestExamLink(code: string) {
  return useQuery({
    queryKey: examLinkKeys.guest(code),
    queryFn: ({ signal }) => examLinksApi.guestLink(code, signal),
    refetchOnMount: "always",
  });
}

/** Without details the browser's guest starts again; with them it is a new person. */
export function useStartAsGuest(code: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (details: GuestDetails | null) => {
      if (details) await examLinksApi.createGuest(code, details);
      return examLinksApi.startAsGuest(code);
    },
    onSuccess: (view) => queryClient.setQueryData(examAttemptKeys.detail(view.id), view),
    onSettled: () => queryClient.invalidateQueries({ queryKey: examLinkKeys.guest(code) }),
  });
}

export function useForgetGuest(code: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => examLinksApi.forgetGuest(code),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: examLinkKeys.guest(code) }),
  });
}
