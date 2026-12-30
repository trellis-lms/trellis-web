"use client";

import dynamic from "next/dynamic";

// Rendered on the server like any section, with the code in chunks of its own: the home page's
// chunk is listed for other routes too, which would otherwise carry the phone page with it.

/** The phone page down to the four ways to study a line. */
export const PhoneLead = dynamic(() =>
  import("./PhoneLeadContent").then((module) => module.PhoneLeadContent),
);

/** The phone page's part for teachers, after the films. */
export const PhoneTeachersSlot = dynamic(() =>
  import("./PhoneTeachers").then((module) => module.PhoneTeachers),
);
