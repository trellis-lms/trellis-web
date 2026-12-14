import type {
  OVERVIEW_AGENDA_KINDS,
  OVERVIEW_AREAS,
  OVERVIEW_RELATIONSHIPS,
  OVERVIEW_ROW_STATUSES,
  OVERVIEW_STATES,
} from "./overview.constants";
export type OverviewState = (typeof OVERVIEW_STATES)[keyof typeof OVERVIEW_STATES];
export type RelationshipFilter = (typeof OVERVIEW_RELATIONSHIPS)[keyof typeof OVERVIEW_RELATIONSHIPS];
export type OverviewRowStatus = (typeof OVERVIEW_ROW_STATUSES)[keyof typeof OVERVIEW_ROW_STATUSES];
export type OverviewArea = (typeof OVERVIEW_AREAS)[keyof typeof OVERVIEW_AREAS];
export type OverviewAgendaKind = (typeof OVERVIEW_AGENDA_KINDS)[keyof typeof OVERVIEW_AGENDA_KINDS];
export type OverviewRelationship = {
  id: string;
  title: string;
  relationship: Exclude<RelationshipFilter, typeof OVERVIEW_RELATIONSHIPS.ALL>;
  status: OverviewRowStatus;
  lastActivity: string;
  href: string;
};
export type OverviewAgendaItem = {
  id: string;
  title: string;
  area: OverviewArea;
  kind: OverviewAgendaKind;
  deadline: string;
  href: string;
};
export type Overview = {
  date: string;
  learning: {
    courseCount: number;
    classes: number;
    due: number;
    weeklyCompleted: number;
    weeklyTarget: number;
    continueCourse?: { title: string; progress: number; href: string };
  };
  teaching: {
    draft: number;
    published: number;
    archived: number;
    classes: number;
    students: number;
    grading: number;
    recentCourse?: { title: string; href: string };
  };
  agenda: OverviewAgendaItem[];
};
