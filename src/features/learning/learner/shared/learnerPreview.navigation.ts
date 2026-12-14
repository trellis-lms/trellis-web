import { PRACTICE_MODE_ROUTES } from "@/shared/constants/routes/practiceMode.routes";
import { STUDY_PACK_ROUTES } from "@/shared/constants/routes/studyPack.routes";
import { CLASSROOM_ROUTES } from "@/shared/constants/routes/classroom.routes";
import { WORKBOOK_ROUTES } from "@/shared/constants/routes/workbook.routes";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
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
  Users,
  ClipboardCheck,
  FileText,
  Bookmark,
  Award,
} from "@/ui/icons/lucide";
import { LEARNER_PREVIEW_ROUTES as R } from "@/shared/constants/routes/learnerPreview.routes";
import type { NavGroup } from "../../shell/LearningShell";
export const LEARNER_PREVIEW_NAV: readonly NavGroup[] = [
  {
    titleKey: null,
    items: [
      { key: "dashboard", icon: Home, href: R.home },
      { key: "myCourses", icon: BookOpen, href: R.courses, matchDescendants: true },
      { key: "myClasses", icon: Users, href: R.classes },
      { key: "assignmentsAndTests", icon: ClipboardCheck, href: R.assignments },
      { key: "catalog", icon: Library, href: LEARNING_ROUTES.catalog },
      { key: "messages", icon: MessageSquare, href: LEARNING_ROUTES.learnMessages, hasDot: true },
      { key: "classroom", icon: MessageSquare, href: CLASSROOM_ROUTES.learning },
    ],
  },
  {
    titleKey: "selfStudyLabel",
    items: [
      { key: "practiceModes", icon: RotateCcw, href: PRACTICE_MODE_ROUTES.learning },
      { key: "studyPacks", icon: BookOpen, href: STUDY_PACK_ROUTES.learning },
      { key: "progress", icon: BarChart3, href: R.progress },
      { key: "achievements", icon: Award, href: LEARNING_ROUTES.learnAchievements },
      { key: "notes", icon: FileText, href: LEARNING_ROUTES.learnNotes },
      { key: "bookmarks", icon: Bookmark, href: LEARNING_ROUTES.learnBookmarks },
      { key: "studyPlan", icon: Calendar, href: R.studyPlan },
      { key: "practiceLibrary", icon: Library, href: R.library, matchDescendants: true },
      { key: "workbooks", icon: BookOpen, href: WORKBOOK_ROUTES.learning },
      { key: "revisions", icon: RotateCcw, href: WORKBOOK_ROUTES.revisions },
      { key: "practiceReview", icon: RotateCcw, href: R.review, matchDescendants: true },
      { key: "aiTutor", icon: MessageSquare, href: R.tutor, matchDescendants: true },
      { key: "pronunciation", icon: Mic, href: R.pronunciation, matchDescendants: true },
      { key: "privacy", icon: ShieldCheck, href: R.settings, matchDescendants: true },
    ],
  },
];
