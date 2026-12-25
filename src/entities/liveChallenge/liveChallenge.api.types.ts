import type { components } from "@/shared/api/generated/openapi";
import type { LIVE_IN, LIVE_OUT } from "./liveChallenge.api.constants";

type Schemas = components["schemas"];

export type LiveChallengeHead = Schemas["LiveChallengeHeadView"];
export type LiveChallengePageDto = Schemas["LiveChallengePage"];
export type LiveChallengeDto = Schemas["LiveChallengeView"];
export type LiveResultsDto = Schemas["LiveResultsView"];
export type CreateLiveChallengeBody = Schemas["CreateLiveChallengeRequest"];
export type CreatedLiveChallenge = Schemas["CreatedLiveChallengeView"];
export type LiveTicket = Schemas["LiveTicketView"];
export type MyLiveChallengePageDto = Schemas["MyLiveChallengePage"];
export type MyLiveChallengeDto = Schemas["MyLiveChallengeView"];
export type MyLiveResultDto = Schemas["MyLiveResultView"];

export type LiveSnapshotDto = Schemas["LiveSnapshotMessage"];
export type LiveClosedDto = Schemas["LiveQuestionClosedMessage"];
export type LiveOpenDto = Schemas["LiveQuestionOpenMessage"];
export type LivePrepareDto = Schemas["LiveQuestionPrepareMessage"];
export type LiveFinishedDto = Schemas["LiveFinishedMessage"];
export type LiveStandingDto = Schemas["LiveStanding"];
export type LiveOwnResultDto = Schemas["LiveOwnResult"];
export type LivePictureDto = Schemas["LivePicture"];

type Message<Type extends string, Data> = { type: Type; data: Data };

export type LiveServerMessage =
  | Message<typeof LIVE_IN.SNAPSHOT, LiveSnapshotDto>
  | Message<typeof LIVE_IN.LOBBY, Schemas["LiveLobbyMessage"]>
  | Message<typeof LIVE_IN.PREPARE, LivePrepareDto>
  | Message<typeof LIVE_IN.OPEN, LiveOpenDto>
  | Message<typeof LIVE_IN.CLOSING, Schemas["LiveQuestionClosingMessage"]>
  | Message<typeof LIVE_IN.CLOSED, LiveClosedDto>
  | Message<typeof LIVE_IN.ACCEPTED, Schemas["LiveAnswerAcceptedMessage"]>
  | Message<typeof LIVE_IN.REFUSED, Schemas["LiveAnswerRefusedMessage"]>
  | Message<typeof LIVE_IN.PROGRESS, Schemas["LiveProgressMessage"]>
  | Message<typeof LIVE_IN.PAUSED, Schemas["LiveRoomPausedMessage"]>
  | Message<typeof LIVE_IN.FINISHED, LiveFinishedDto>
  | Message<typeof LIVE_IN.PONG, Schemas["LivePongMessage"]>
  | Message<typeof LIVE_IN.REMOVED, Schemas["LiveRemovedMessage"]>
  | Message<typeof LIVE_IN.ERROR, Schemas["LiveErrorMessage"]>;

export type LiveHostStep = Exclude<
  (typeof LIVE_OUT)[keyof typeof LIVE_OUT],
  typeof LIVE_OUT.ANSWER | typeof LIVE_OUT.PING | typeof LIVE_OUT.REMOVE_PLAYER
>;

export type LiveClientMessage =
  | Message<typeof LIVE_OUT.ANSWER, Schemas["LiveAnswerCommand"]>
  | Message<typeof LIVE_OUT.PING, Schemas["LivePingCommand"]>
  | Message<LiveHostStep, Schemas["LiveHostCommand"]>
  | Message<typeof LIVE_OUT.REMOVE_PLAYER, Schemas["LiveRemovePlayerCommand"]>;
