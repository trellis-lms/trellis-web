import type { Locale } from "@/i18n/routing";

/** Who the about page introduces. Everything here is public. */
export const MAKER: { name: string; linkedInUrl: string | null } = {
  name: "Tam Nguyen Thanh",
  /** Until the address is known the page shows no contact, rather than a link that leads nowhere. */
  linkedInUrl: null,
};

/** The student's home page in the reader's own language, taken from the app with its sample data. */
export const ABOUT_SHOT = {
  WIDTH: 2560,
  HEIGHT: 1500,
  SRC: {
    vi: "/images/about/home-vi.jpg",
    en: "/images/about/home-en.jpg",
    zh: "/images/about/home-zh.jpg",
  } satisfies Record<Locale, string>,
} as const;
