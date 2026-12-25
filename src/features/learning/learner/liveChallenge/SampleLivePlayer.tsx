"use client";
import { useEffect } from "react";
import {
  answerQuestion,
  isRoomOver,
  playerView,
  seatPlayer,
} from "@/entities/liveChallenge/liveChallenge.sample";
import { changeRoom, useSampleRoom } from "@/entities/liveChallenge/liveChallenge.sampleStore";
import { useStudentClasses } from "../classes/useStudentClasses";
import { LivePlayer } from "./LivePlayer";

/** Opening the page takes a seat in the sample room, as opening the socket will. */
export function SampleLivePlayer({ roomId }: { roomId: string }) {
  const { room, now } = useSampleRoom(roomId),
    { classes, memberId } = useStudentClasses();
  const name = classes
    .find((item) => item.group.id === room?.classId)
    ?.group.members.find((member) => member.id === memberId)?.name;
  const isJoining = Boolean(room && name && !isRoomOver(room));
  useEffect(() => {
    if (isJoining && name)
      changeRoom(roomId, (current, at) => seatPlayer(current, { id: memberId, name }, at));
  }, [isJoining, roomId, memberId, name]);
  return (
    <LivePlayer
      // A classmate of another class finds no room, as the server will answer.
      room={room && name ? playerView(room, memberId, now) : null}
      now={now}
      actions={{
        answer: (position, choices) =>
          changeRoom(roomId, (current, at) => answerQuestion(current, memberId, position, choices, at)),
      }}
    />
  );
}
