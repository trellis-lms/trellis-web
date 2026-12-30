import { FlashCard } from "./FlashCard";
import { ListenCard } from "./ListenCard";
import { RebuildCard } from "./RebuildCard";
import { RepeatCard } from "./RepeatCard";

/** The four cards of the phone page's rail, loaded as one piece. */
export function ModeCards() {
  return (
    <>
      <ListenCard />
      <RebuildCard />
      <FlashCard />
      <RepeatCard />
    </>
  );
}
