import { PhoneModes } from "./PhoneModes";
import { PhoneStage } from "./PhoneStage";
import { PhoneStart } from "./PhoneStart";

export function PhoneLeadContent() {
  return (
    <>
      <PhoneStage />
      <PhoneStart />
      <PhoneModes />
    </>
  );
}
