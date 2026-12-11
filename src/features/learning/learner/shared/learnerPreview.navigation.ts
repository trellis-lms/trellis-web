import { PRACTICE_MODE_ROUTES } from "@/shared/constants/routes/practiceMode.routes";
import { CLASSROOM_ROUTES } from "@/shared/constants/routes/classroom.routes";
import { WORKBOOK_ROUTES } from "@/shared/constants/routes/workbook.routes";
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
      { key: "practiceLibrary", icon: Library, href: R.library, matchDescendants: true },
      { key: "classroom", icon: MessageSquare, href: CLASSROOM_ROUTES.learning },
      { key: "practiceModes", icon: RotateCcw, href: PRACTICE_MODE_ROUTES.learning },
      { key: "workbooks", icon: BookOpen, href: WORKBOOK_ROUTES.learning },
      { key: "revisions", icon: RotateCcw, href: WORKBOOK_ROUTES.revisions },
      { key: "practiceReview", icon: RotateCcw, href: R.review, matchDescendants: true },
      { key: "studyPlan", icon: Calendar, href: R.studyPlan },
      { key: "progress", icon: BarChart3, href: R.progress },
      { key: "aiTutor", icon: MessageSquare, href: R.tutor, matchDescendants: true },
      { key: "pronunciation", icon: Mic, href: R.pronunciation, matchDescendants: true },
      { key: "privacy", icon: ShieldCheck, href: R.settings, matchDescendants: true },
    ],
  },
];
