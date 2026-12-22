import type { LucideIcon } from "lucide-react";
import { WORD_TOPICS } from "@/entities/learning/review/review.topics.constants";
import type { WordTopic } from "@/entities/learning/review/review.types";
import {
  Briefcase,
  Dumbbell,
  GraduationCap,
  HeartPulse,
  Home,
  Landmark,
  Laptop,
  Leaf,
  Palette,
  PawPrint,
  Plane,
  Scale,
  Shirt,
  Smile,
  UserRound,
  Users,
  UtensilsCrossed,
  Wallet,
} from "@/ui/icons/lucide";

export const TOPIC_ICONS: Record<WordTopic, LucideIcon> = {
  [WORD_TOPICS.FEELINGS]: Smile,
  [WORD_TOPICS.CHARACTER]: UserRound,
  [WORD_TOPICS.PEOPLE]: Users,
  [WORD_TOPICS.HOME]: Home,
  [WORD_TOPICS.FOOD]: UtensilsCrossed,
  [WORD_TOPICS.CLOTHES]: Shirt,
  [WORD_TOPICS.HEALTH]: HeartPulse,
  [WORD_TOPICS.SCHOOL]: GraduationCap,
  [WORD_TOPICS.WORK]: Briefcase,
  [WORD_TOPICS.MONEY]: Wallet,
  [WORD_TOPICS.TRAVEL]: Plane,
  [WORD_TOPICS.NATURE]: Leaf,
  [WORD_TOPICS.ANIMALS]: PawPrint,
  [WORD_TOPICS.ARTS]: Palette,
  [WORD_TOPICS.SPORTS]: Dumbbell,
  [WORD_TOPICS.TECHNOLOGY]: Laptop,
  [WORD_TOPICS.LAW]: Scale,
  [WORD_TOPICS.CULTURE]: Landmark,
};

export const UNSORTED_ID = "unsorted-words";
export const TILE_WORDS = 4;
export const UNSORTED_PAGE_SIZE = 4;
export const NAMED_LANGUAGES = 2;
