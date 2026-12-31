import type { LucideIcon } from "lucide-react";
import type { NavIconKey } from "@/shared/navigation/appAreas.types";
import {
  Bell,
  BookOpen,
  BookX,
  Captions,
  CircleUserRound,
  Clapperboard,
  ClipboardCheck,
  FileText,
  GraduationCap,
  History,
  Home,
  Languages,
  Layers,
  LayoutDashboard,
  Library,
  Lightbulb,
  ListChecks,
  LockKeyhole,
  Mail,
  Megaphone,
  MessageSquare,
  NotebookPen,
  RotateCcw,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
} from "@/ui/icons/lucide";

/** The tile fills pages use for the same things: exams blue, videos rose, own sets amber. */
const TILES = {
  INFO: "bg-info-subtle",
  MINT: "bg-tint-mint",
  AMBER: "bg-tint-amber",
  ROSE: "bg-tint-rose",
  PLAIN: "bg-surface-sunken",
} as const;

type NavLook = { icon: LucideIcon; tile: string };

/** The registry names icons; this resolves each to its icon and tile. `Record` makes a missing entry a type error. */
export const NAV_LOOKS: Record<NavIconKey, NavLook> = {
  bell: { icon: Bell, tile: TILES.ROSE },
  bookOpen: { icon: BookOpen, tile: TILES.AMBER },
  bookX: { icon: BookX, tile: TILES.ROSE },
  circleUser: { icon: CircleUserRound, tile: TILES.PLAIN },
  captions: { icon: Captions, tile: TILES.AMBER },
  languages: { icon: Languages, tile: TILES.MINT },
  clapperboard: { icon: Clapperboard, tile: TILES.ROSE },
  clipboardCheck: { icon: ClipboardCheck, tile: TILES.INFO },
  fileText: { icon: FileText, tile: TILES.AMBER },
  graduationCap: { icon: GraduationCap, tile: TILES.INFO },
  history: { icon: History, tile: TILES.MINT },
  home: { icon: Home, tile: TILES.INFO },
  layers: { icon: Layers, tile: TILES.MINT },
  layoutDashboard: { icon: LayoutDashboard, tile: TILES.INFO },
  library: { icon: Library, tile: TILES.AMBER },
  lightbulb: { icon: Lightbulb, tile: TILES.AMBER },
  listChecks: { icon: ListChecks, tile: TILES.MINT },
  lockKeyhole: { icon: LockKeyhole, tile: TILES.INFO },
  mail: { icon: Mail, tile: TILES.INFO },
  megaphone: { icon: Megaphone, tile: TILES.ROSE },
  notebookPen: { icon: NotebookPen, tile: TILES.AMBER },
  messageSquare: { icon: MessageSquare, tile: TILES.INFO },
  rotateCcw: { icon: RotateCcw, tile: TILES.MINT },
  settings: { icon: Settings, tile: TILES.PLAIN },
  shieldCheck: { icon: ShieldCheck, tile: TILES.MINT },
  sparkles: { icon: Sparkles, tile: TILES.AMBER },
  users: { icon: Users, tile: TILES.MINT },
};
