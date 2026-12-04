import {
  Home,
  BookOpen,
  Library,
  RotateCcw,
  Calendar,
  BarChart3,
  MessageSquare,
  Mic,
  ShieldCheck,
} from "@/ui/icons/lucide";
import { LEARNER_PREVIEW_ROUTES as R } from "@/shared/constants/routes/learnerPreview.routes";
import type { NavGroup } from "../../shell/LearningShell";
export const LEARNER_PREVIEW_NAV: readonly NavGroup[] = [
  {
    titleKey: null,
    items: [
      { key: "dashboard", icon: Home, href: R.home },
      { key: "myCourses", icon: BookOpen, href: R.courses, matchDescendants: true },
      { key: "practiceLibrary", icon: Library, href: R.library, isDisabled: true, matchDescendants: true },
      { key: "practiceReview", icon: RotateCcw, href: R.review, isDisabled: true, matchDescendants: true },
      { key: "studyPlan", icon: Calendar, href: R.studyPlan, isDisabled: true },
      { key: "progress", icon: BarChart3, href: R.progress, isDisabled: true },
      { key: "aiTutor", icon: MessageSquare, href: R.tutor, isDisabled: true, matchDescendants: true },
      { key: "pronunciation", icon: Mic, href: R.pronunciation, isDisabled: true, matchDescendants: true },
      { key: "privacy", icon: ShieldCheck, href: R.settings, isDisabled: true, matchDescendants: true },
    ],
  },
];
