import { PERMISSIONS } from "@/entities/auth/auth.constants";
import {
  GLOBAL_SCOPE,
  GRANTABLE_ROLES,
  ROLE_GRANT_ERRORS,
  ROLE_GRANT_QUERY,
  ROLE_GRANTS_API,
} from "@/entities/identityAdmin/grants/roleGrants.constants";
import type {
  RoleGrant,
  RoleGrantPage,
  RoleGrantRequest,
} from "@/entities/identityAdmin/grants/roleGrants.types";
import {
  ADMIN_USER_ERRORS,
  ADMIN_USER_FIELDS,
  ADMIN_USER_LIST_PARAMS,
  ADMIN_USER_PROTECTIONS,
  ADMIN_USER_QUERY,
  ADMIN_USER_REASON_MAX_LENGTH,
  ADMIN_USER_STATUSES,
  ADMIN_USER_TYPES,
  ADMIN_USERS_API,
  SESSION_END_REASONS,
} from "@/entities/identityAdmin/users/adminUsers.constants";
import type {
  AdminUserDetail,
  AdminUserListItem,
  AdminUserListPage,
  AdminUserSession,
  AdminUserSessionPage,
  AdminUserSummary,
} from "@/entities/identityAdmin/users/adminUsers.types";
import { HTTP_HEADERS, HTTP_METHODS, HTTP_STATUS, PROBLEM_TYPES } from "@/shared/constants/http";
import { CURSOR_QUERY } from "@/shared/constants/pagination";
import { guard } from "./guard";
import { json, noContent, problem, type MockRoute } from "./router";

const DEFAULT_FIRST = 20;
const MAX_FIRST = 100;
const VALIDATION_FAILED = "VALIDATION_FAILED";
const NOT_FOUND = "NOT_FOUND";
const PLATFORM_ADMIN = GRANTABLE_ROLES.PLATFORM_ADMIN;
const MOBILE_APP_AGENT = "Sample mobile app";
/** An account last seen within this many days still has its session open. */
const OPEN_SESSION_DAYS = 2;

/**
 * The directory has no real accounts to read in a browser, so these are the sample ones: the teachers
 * and students of the teaching sample (a student's email is the one the Students page shows), with a
 * spread of roles, states and last sign-ins so every filter has something to show.
 */
type SamplePerson = {
  name: string;
  email: string;
  roles: string[];
  createdDaysAgo: number;
  status?: StoredUser["status"];
  type?: StoredUser["type"];
  /** Days since the last sign-in; absent means the account never signed in. */
  seenDaysAgo?: number;
  onMobile?: boolean;
};
const learner = (
  name: string,
  memberId: string,
  createdDaysAgo: number,
  rest: Partial<SamplePerson> = {},
): SamplePerson => ({
  name,
  email: `learner${memberId}@example.test`,
  roles: [GRANTABLE_ROLES.LEARNER],
  createdDaysAgo,
  ...rest,
});
const SAMPLE_PEOPLE: readonly SamplePerson[] = [
  {
    name: "Phạm Văn Đức",
    email: "duc.pham@example.test",
    roles: [GRANTABLE_ROLES.INSTRUCTOR],
    createdDaysAgo: 110,
    seenDaysAgo: 0,
  },
  {
    name: "Ngô Thị Mai",
    email: "mai.ngo@example.test",
    roles: [GRANTABLE_ROLES.INSTRUCTOR],
    createdDaysAgo: 75,
    seenDaysAgo: 6,
  },
  {
    name: "Hồ Thanh Bình",
    email: "binh.ho@example.test",
    roles: [GRANTABLE_ROLES.INSTRUCTOR],
    createdDaysAgo: 150,
    status: ADMIN_USER_STATUSES.DISABLED,
    seenDaysAgo: 41,
  },
  {
    name: "Đào Thu Trang",
    email: "trang.dao@example.test",
    roles: [GRANTABLE_ROLES.STAFF],
    createdDaysAgo: 95,
    seenDaysAgo: 1,
    onMobile: true,
  },
  {
    name: "Hana Kim",
    email: "hana@example.test",
    roles: [GRANTABLE_ROLES.LEARNER],
    createdDaysAgo: 85,
    seenDaysAgo: 1,
  },
  learner("Jamie Park", "1004", 70, { seenDaysAgo: 2 }),
  learner("Sam Rivera", "1005", 70, { seenDaysAgo: 1, onMobile: true }),
  learner("Priya Shah", "1012", 66, { seenDaysAgo: 4 }),
  learner("Omar Haddad", "1013", 66, { status: ADMIN_USER_STATUSES.DISABLED, seenDaysAgo: 19 }),
  learner("Trịnh Mai Phương", "1014", 2, { status: ADMIN_USER_STATUSES.PENDING_VERIFICATION }),
  learner("Diego Alvarez", "1022", 58, { seenDaysAgo: 3 }),
  learner("Aisha Khan", "1023", 58, { seenDaysAgo: 0, onMobile: true }),
  learner("Lucas Meyer", "1024", 58, { status: ADMIN_USER_STATUSES.DISABLED, seenDaysAgo: 24 }),
  learner("Mai Tran", "1025", 52, { seenDaysAgo: 1 }),
  learner("Đinh Văn Khoa", "1026", 52, { seenDaysAgo: 9 }),
  learner("Lena Fischer", "1027", 52, { seenDaysAgo: 5 }),
  learner("Nguyễn Gia Bảo", "1031", 38, { seenDaysAgo: 0 }),
  learner("Trần Thu Hà", "1032", 38, { seenDaysAgo: 1 }),
  learner("Lê Quốc Huy", "1033", 37, { seenDaysAgo: 0, onMobile: true }),
  learner("Phạm Ngọc Lan", "1034", 37, { seenDaysAgo: 12 }),
  learner("Hoàng Đức Tài", "1035", 37, { seenDaysAgo: 3 }),
  learner("Vũ Khánh Linh", "1036", 31, { seenDaysAgo: 2 }),
  learner("Đặng Hoàng Nam", "1041", 29, { seenDaysAgo: 0 }),
  learner("Bùi Thanh Tâm", "1042", 29, { seenDaysAgo: 1 }),
  learner("Ngô Minh Châu", "1043", 28, { seenDaysAgo: 7 }),
  learner("Đỗ Anh Tuấn", "1044", 28, { status: ADMIN_USER_STATUSES.DISABLED, seenDaysAgo: 15 }),
  learner("Lý Bảo Châu", "1051", 120, { seenDaysAgo: 33 }),
  learner("Phan Gia Hân", "1052", 120, { seenDaysAgo: 36 }),
  {
    name: "Lâm Quỳnh Anh",
    email: "quynh.anh@example.test",
    roles: [GRANTABLE_ROLES.LEARNER],
    createdDaysAgo: 1,
    status: ADMIN_USER_STATUSES.PENDING_VERIFICATION,
  },
  {
    name: "Tạ Tiến Dũng",
    email: "tien.dung@example.test",
    roles: [GRANTABLE_ROLES.LEARNER],
    createdDaysAgo: 5,
    status: ADMIN_USER_STATUSES.PENDING_VERIFICATION,
  },
  {
    name: "Notification stats worker",
    email: "stats-worker@example.test",
    roles: [],
    createdDaysAgo: 180,
    type: ADMIN_USER_TYPES.SERVICE,
  },
  {
    name: "Report exporter",
    email: "exporter@example.test",
    roles: [],
    createdDaysAgo: 45,
    type: ADMIN_USER_TYPES.SERVICE,
    status: ADMIN_USER_STATUSES.DISABLED,
  },
];

function sessionsOf(person: SamplePerson): AdminUserSession[] {
  if (person.seenDaysAgo === undefined) return [];
  const seen = person.seenDaysAgo;
  const open = seen <= OPEN_SESSION_DAYS && person.status !== ADMIN_USER_STATUSES.DISABLED;
  return [
    sessionOf({
      active: open,
      createdAt: daysAgo(seen),
      ...(person.onMobile ? { userAgent: MOBILE_APP_AGENT } : {}),
      ...(open
        ? {}
        : {
            endedAt: daysAgo(Math.max(seen - 1, 0)),
            endReason:
              person.status === ADMIN_USER_STATUSES.DISABLED
                ? SESSION_END_REASONS.ACCOUNT_DISABLED
                : SESSION_END_REASONS.EXPIRED,
          }),
    }),
  ];
}

type StoredUser = {
  id: string;
  displayName: string;
  email?: string;
  status: AdminUserDetail["status"];
  type: AdminUserDetail["type"];
  createdAt: string;
  updatedAt: string;
  emailVerifiedAt?: string;
  lastSignInAt?: string;
  sessions: AdminUserSession[];
  grants: RoleGrant[];
};

let nextGrantId = 1;
let nextSessionId = 1;

const DAY_MS = 86_400_000;
const daysAgo = (days: number) => new Date(Date.now() - days * DAY_MS).toISOString();

function grantOf(role: string, subject: { id: string; type: StoredUser["type"] }): RoleGrant {
  return {
    id: nextGrantId++,
    role,
    scopeType: GLOBAL_SCOPE.TYPE,
    scopeId: GLOBAL_SCOPE.ID,
    subjectId: subject.id,
    subjectType: subject.type,
    grantedAt: daysAgo(30),
    grantedBy: "seed",
  };
}

function sessionOf(
  overrides: Partial<AdminUserSession> & Pick<AdminUserSession, "active" | "createdAt">,
): AdminUserSession {
  return {
    id: String(nextSessionId++),
    userAgent: "Mozilla/5.0 (sample browser)",
    clientIp: "203.0.113.7",
    ...overrides,
  };
}

function userOf(
  id: string,
  displayName: string,
  email: string | undefined,
  options: {
    status?: StoredUser["status"];
    type?: StoredUser["type"];
    roles?: string[];
    sessions?: AdminUserSession[];
    createdDaysAgo: number;
  },
): StoredUser {
  const type = options.type ?? ADMIN_USER_TYPES.USER;
  const created = daysAgo(options.createdDaysAgo);
  return {
    id,
    displayName,
    email,
    status: options.status ?? ADMIN_USER_STATUSES.ACTIVE,
    type,
    createdAt: created,
    updatedAt: created,
    emailVerifiedAt: options.status === ADMIN_USER_STATUSES.PENDING_VERIFICATION ? undefined : created,
    lastSignInAt: options.sessions?.[0]?.createdAt,
    sessions: options.sessions ?? [],
    grants: (options.roles ?? []).map((role) => grantOf(role, { id, type })),
  };
}

/** Email of the account each mock sign-in maps to, so "my own account" can be told apart (backend: the caller). */
function seedDirectory(): StoredUser[] {
  const manySessions = Array.from({ length: 12 }, (_, index) =>
    sessionOf({
      active: index === 0,
      createdAt: daysAgo(index + 1),
      ...(index === 0
        ? {}
        : {
            endedAt: daysAgo(index),
            endReason: index % 2 ? SESSION_END_REASONS.LOGOUT : SESSION_END_REASONS.EXPIRED,
          }),
    }),
  );
  return [
    userOf("1", "Lan Chi", "admin@example.test", {
      roles: [PLATFORM_ADMIN, GRANTABLE_ROLES.NOTIFICATION_ADMIN],
      sessions: [sessionOf({ active: true, createdAt: daysAgo(0) })],
      createdDaysAgo: 120,
    }),
    userOf("2", "Minh Anh", "member@example.test", {
      roles: [GRANTABLE_ROLES.LEARNER],
      sessions: manySessions,
      createdDaysAgo: 90,
    }),
    userOf("3", "Quang Huy", "staff@example.test", {
      roles: [GRANTABLE_ROLES.STAFF],
      sessions: [
        sessionOf({ active: true, createdAt: daysAgo(1) }),
        sessionOf({ active: true, createdAt: daysAgo(2), userAgent: MOBILE_APP_AGENT }),
        sessionOf({
          active: false,
          createdAt: daysAgo(10),
          endedAt: daysAgo(9),
          endReason: SESSION_END_REASONS.ADMIN_REVOKED,
        }),
      ],
      createdDaysAgo: 80,
    }),
    userOf("4", "An Nguyen", "new@example.test", {
      status: ADMIN_USER_STATUSES.PENDING_VERIFICATION,
      createdDaysAgo: 3,
    }),
    userOf("5", "Thu Ha", "thu.ha@example.test", {
      status: ADMIN_USER_STATUSES.DISABLED,
      roles: [GRANTABLE_ROLES.LEARNER],
      sessions: [
        sessionOf({
          active: false,
          createdAt: daysAgo(14),
          endedAt: daysAgo(12),
          endReason: SESSION_END_REASONS.ACCOUNT_DISABLED,
        }),
      ],
      createdDaysAgo: 60,
    }),
    userOf("6", "Transcript worker", "worker@example.test", {
      type: ADMIN_USER_TYPES.SERVICE,
      createdDaysAgo: 200,
    }),
    ...SAMPLE_PEOPLE.map((person, index) =>
      userOf(String(7 + index), person.name, person.email, {
        status: person.status,
        type: person.type,
        roles: person.roles,
        sessions: sessionsOf(person),
        createdDaysAgo: person.createdDaysAgo,
      }),
    ),
  ];
}

// In memory, like the backend's tables: reloading the page keeps it, restarting the dev server resets it.
const directory: StoredUser[] = seedDirectory();

const activeSessions = (user: StoredUser) => user.sessions.filter((session) => session.active);
const isGlobal = (grant: RoleGrant) =>
  grant.scopeType === GLOBAL_SCOPE.TYPE && grant.scopeId === GLOBAL_SCOPE.ID;

function toSummary(user: StoredUser): AdminUserSummary {
  return {
    id: user.id,
    displayName: user.displayName,
    email: user.email,
    status: user.status,
    type: user.type,
    createdAt: user.createdAt,
    emailVerifiedAt: user.emailVerifiedAt,
    protection: protectionOf(user),
  };
}

function protectionOf(user: StoredUser): AdminUserSummary["protection"] {
  if (user.type === ADMIN_USER_TYPES.SERVICE) return ADMIN_USER_PROTECTIONS.SERVICE;
  return isLastAdmin(user) ? ADMIN_USER_PROTECTIONS.LAST_ADMIN : undefined;
}

const globalRoles = (user: StoredUser) => user.grants.filter(isGlobal).map((grant) => grant.role);

function toListItem(user: StoredUser): AdminUserListItem {
  return { ...toSummary(user), globalRoles: globalRoles(user), lastSignInAt: user.lastSignInAt };
}

/** Both ends included; an account that never signed in is outside every sign-in range. */
function signedInWithin(user: StoredUser, query: URLSearchParams): boolean {
  const from = query.get(ADMIN_USER_LIST_PARAMS.SIGNED_IN_FROM);
  const to = query.get(ADMIN_USER_LIST_PARAMS.SIGNED_IN_TO);
  if (query.get(ADMIN_USER_LIST_PARAMS.NEVER_SIGNED_IN) === String(true)) return !user.lastSignInAt;
  if (!from && !to) return true;
  if (!user.lastSignInAt) return false;
  const at = Date.parse(user.lastSignInAt);
  return (!from || at >= Date.parse(from)) && (!to || at <= Date.parse(to));
}

function toDetail(user: StoredUser): AdminUserDetail {
  return {
    ...toSummary(user),
    updatedAt: user.updatedAt,
    lastSignInAt: user.lastSignInAt,
    activeSessionCount: activeSessions(user).length,
    globalRoles: globalRoles(user),
    emergencyAccount: false,
    emailManagedExternally: false,
  };
}

/** The backend's `isOnlyActiveHolder`: nobody else who is active holds the role that carries `user:manage`. */
function isLastAdmin(user: StoredUser): boolean {
  const holds = (candidate: StoredUser) => candidate.grants.some((grant) => grant.role === PLATFORM_ADMIN);
  return (
    user.status === ADMIN_USER_STATUSES.ACTIVE &&
    holds(user) &&
    !directory.some(
      (other) => other.id !== user.id && other.status === ADMIN_USER_STATUSES.ACTIVE && holds(other),
    )
  );
}

/** Opaque to the client like the real HMAC cursor; here just the offset of the next row. */
const encodeCursor = (offset: number) => btoa(String(offset));
function decodeCursor(cursor: string | null): number {
  if (!cursor) return 0;
  const offset = Number.parseInt(atob(cursor), 10);
  return Number.isInteger(offset) && offset >= 0 ? offset : 0;
}
function firstParam(query: URLSearchParams): number {
  const value = Number.parseInt(query.get(CURSOR_QUERY.FIRST) ?? "", 10);
  return Number.isInteger(value) && value > 0 ? Math.min(value, MAX_FIRST) : DEFAULT_FIRST;
}

function pageOfItems<T>(
  items: readonly T[],
  query: URLSearchParams,
): { items: T[]; hasNext: boolean; nextCursor?: string } {
  const offset = decodeCursor(query.get(CURSOR_QUERY.AFTER));
  const first = firstParam(query);
  const hasNext = offset + first < items.length;
  return {
    items: items.slice(offset, offset + first),
    hasNext,
    ...(hasNext ? { nextCursor: encodeCursor(offset + first) } : {}),
  };
}

const notFound = (path: string, detail: string) => problem(path, HTTP_STATUS.NOT_FOUND, NOT_FOUND, detail);

function reasonOf(body: unknown): string | null {
  const reason = typeof body === "object" && body !== null ? Reflect.get(body, "reason") : undefined;
  if (typeof reason !== "string") return null;
  const trimmed = reason.trim();
  return trimmed && trimmed.length <= ADMIN_USER_REASON_MAX_LENGTH ? trimmed : null;
}

const invalidReason = (path: string) =>
  problem(
    path,
    HTTP_STATUS.UNPROCESSABLE_ENTITY,
    VALIDATION_FAILED,
    "Give a reason of up to 500 characters.",
    PROBLEM_TYPES.VALIDATION,
  );

const missingKey = (path: string) =>
  problem(path, HTTP_STATUS.BAD_REQUEST, VALIDATION_FAILED, "The Idempotency-Key header is required.");

/** Shared front of the five write routes: who may, the key, the account and the reason. */
async function lifecycle(
  request: Request,
  path: string,
  userId: string | undefined,
): Promise<{ error: Response } | { caller: { email: string }; user: StoredUser; reason: string }> {
  const auth = guard(request, path, PERMISSIONS.USER_MANAGE);
  if ("error" in auth) return auth;
  if (!request.headers.get(HTTP_HEADERS.IDEMPOTENCY_KEY)) return { error: missingKey(path) };
  const reason = reasonOf(await request.json().catch(() => null));
  if (!reason) return { error: invalidReason(path) };
  const user = directory.find((candidate) => candidate.id === userId);
  if (!user) return { error: notFound(path, "User not found") };
  return { caller: auth.user, user, reason };
}

function parseGrantRequest(value: unknown): RoleGrantRequest | null {
  if (typeof value !== "object" || value === null) return null;
  const text = (key: string) => {
    const field = Reflect.get(value, key);
    return typeof field === "string" && field ? field : null;
  };
  const role = text("role");
  const subjectId = text("subjectId");
  const scopeType = text("scopeType");
  const scopeId = text("scopeId");
  const subjectType = Object.values(ADMIN_USER_TYPES).find(
    (type) => type === Reflect.get(value, "subjectType"),
  );
  const expiresAt = text("expiresAt") ?? undefined;
  if (!role || !subjectId || !scopeType || !scopeId || !subjectType) return null;
  return { role, subjectId, scopeType, scopeId, subjectType, expiresAt };
}

const isFailure = <T extends object>(result: { error: Response } | T): result is { error: Response } =>
  "error" in result;

export const identityAdminRoutes: MockRoute[] = [
  {
    method: HTTP_METHODS.GET,
    pattern: ADMIN_USERS_API.LIST,
    handler: ({ request, query, path }) => {
      const auth = guard(request, path, PERMISSIONS.USER_READ);
      if ("error" in auth) return auth.error;
      const search = query.get(ADMIN_USER_QUERY.SEARCH)?.trim().toLowerCase() ?? "";
      const status = query.get(ADMIN_USER_QUERY.STATUS);
      const type = query.get(ADMIN_USER_QUERY.TYPE);
      const role = query.get(ADMIN_USER_QUERY.ROLE);
      const createdFrom = query.get(ADMIN_USER_LIST_PARAMS.CREATED_FROM);
      const matches = directory
        .filter(
          (user) =>
            (!status || user.status === status) &&
            (!type || user.type === type) &&
            (!role || globalRoles(user).includes(role)) &&
            (!createdFrom || Date.parse(user.createdAt) >= Date.parse(createdFrom)) &&
            signedInWithin(user, query) &&
            (!search || `${user.displayName} ${user.email ?? ""}`.toLowerCase().includes(search)),
        )
        .toSorted((a, b) => b.createdAt.localeCompare(a.createdAt) || Number(b.id) - Number(a.id));
      const page = pageOfItems(matches, query);
      const body: AdminUserListPage = { ...page, items: page.items.map(toListItem) };
      return json(body);
    },
  },
  {
    method: HTTP_METHODS.GET,
    pattern: ADMIN_USERS_API.DETAIL,
    handler: ({ request, params, path }) => {
      const auth = guard(request, path, PERMISSIONS.USER_READ);
      if ("error" in auth) return auth.error;
      const user = directory.find((candidate) => candidate.id === params.userId);
      return user ? json(toDetail(user)) : notFound(path, "User not found");
    },
  },
  {
    method: HTTP_METHODS.PATCH,
    pattern: ADMIN_USERS_API.DETAIL,
    handler: async ({ request, params, path }) => {
      const auth = guard(request, path, PERMISSIONS.USER_MANAGE);
      if ("error" in auth) return auth.error;
      const user = directory.find((candidate) => candidate.id === params.userId);
      if (!user) return notFound(path, "User not found");
      const body: unknown = await request.json().catch(() => null);
      const name =
        typeof body === "object" && body !== null ? Reflect.get(body, ADMIN_USER_FIELDS.NAME) : undefined;
      // The address would move only once its link is opened, which the mock cannot receive.
      if (typeof name === "string" && name.trim()) user.displayName = name.trim();
      return json(toDetail(user));
    },
  },
  {
    method: HTTP_METHODS.DELETE,
    pattern: ADMIN_USERS_API.DETAIL,
    handler: ({ request, params, path }) => {
      const auth = guard(request, path, PERMISSIONS.USER_DELETE);
      if ("error" in auth) return auth.error;
      const index = directory.findIndex((candidate) => candidate.id === params.userId);
      if (index < 0) return notFound(path, "User not found");
      directory.splice(index, 1);
      return json({ outcome: "DELETED" });
    },
  },
  {
    method: HTTP_METHODS.GET,
    pattern: ADMIN_USERS_API.SESSIONS,
    handler: ({ request, params, query, path }) => {
      const auth = guard(request, path, PERMISSIONS.USER_READ);
      if ("error" in auth) return auth.error;
      const user = directory.find((candidate) => candidate.id === params.userId);
      if (!user) return notFound(path, "User not found");
      const body: AdminUserSessionPage = pageOfItems(
        user.sessions.toSorted((a, b) => b.createdAt.localeCompare(a.createdAt)),
        query,
      );
      return json(body);
    },
  },
  {
    method: HTTP_METHODS.POST,
    pattern: ADMIN_USERS_API.SUSPEND,
    handler: async ({ request, params, path }) => {
      const front = await lifecycle(request, path, params.userId);
      if (isFailure(front)) return front.error;
      const { caller, user, reason: _reason } = front;
      // Same order as the backend: yourself, then already suspended, then the last administrator.
      if (user.email === caller.email) {
        return problem(
          path,
          HTTP_STATUS.CONFLICT,
          ADMIN_USER_ERRORS.SELF_SUSPEND,
          "You cannot suspend your own account",
        );
      }
      if (user.status === ADMIN_USER_STATUSES.DISABLED) {
        return problem(
          path,
          HTTP_STATUS.CONFLICT,
          ADMIN_USER_ERRORS.USER_ALREADY_DISABLED,
          "This account is already suspended",
        );
      }
      if (isLastAdmin(user)) {
        return problem(
          path,
          HTTP_STATUS.CONFLICT,
          ADMIN_USER_ERRORS.LAST_ADMIN_ACCOUNT,
          "This is the last active account that can manage users",
        );
      }
      const now = new Date().toISOString();
      user.status = ADMIN_USER_STATUSES.DISABLED;
      user.updatedAt = now;
      user.sessions = user.sessions.map((session) =>
        session.active
          ? { ...session, active: false, endedAt: now, endReason: SESSION_END_REASONS.ACCOUNT_DISABLED }
          : session,
      );
      return json(toDetail(user));
    },
  },
  {
    method: HTTP_METHODS.POST,
    pattern: ADMIN_USERS_API.SET_PASSWORD,
    handler: async ({ request, params, path }) => {
      const front = await lifecycle(request, path, params.userId);
      if (isFailure(front)) return front.error;
      const { user } = front;
      const now = new Date().toISOString();
      user.updatedAt = now;
      user.sessions = user.sessions.map((session) =>
        session.active
          ? { ...session, active: false, endedAt: now, endReason: SESSION_END_REASONS.PASSWORD_RESET }
          : session,
      );
      return json(toDetail(user));
    },
  },
  {
    method: HTTP_METHODS.POST,
    pattern: ADMIN_USERS_API.RESTORE,
    handler: async ({ request, params, path }) => {
      const front = await lifecycle(request, path, params.userId);
      if (isFailure(front)) return front.error;
      const { user } = front;
      if (user.status !== ADMIN_USER_STATUSES.DISABLED) {
        return problem(
          path,
          HTTP_STATUS.CONFLICT,
          ADMIN_USER_ERRORS.USER_NOT_DISABLED,
          "This account is not suspended",
        );
      }
      user.status = user.emailVerifiedAt
        ? ADMIN_USER_STATUSES.ACTIVE
        : ADMIN_USER_STATUSES.PENDING_VERIFICATION;
      user.updatedAt = new Date().toISOString();
      return json(toDetail(user));
    },
  },
  {
    method: HTTP_METHODS.POST,
    pattern: ADMIN_USERS_API.REVOKE_SESSIONS,
    handler: async ({ request, params, path }) => {
      const front = await lifecycle(request, path, params.userId);
      if (isFailure(front)) return front.error;
      const { user } = front;
      const now = new Date().toISOString();
      const revokedCount = activeSessions(user).length;
      user.sessions = user.sessions.map((session) =>
        session.active
          ? { ...session, active: false, endedAt: now, endReason: SESSION_END_REASONS.ADMIN_REVOKED }
          : session,
      );
      return json({ revokedCount });
    },
  },
  {
    method: HTTP_METHODS.POST,
    pattern: ADMIN_USERS_API.REVOKE_SESSION,
    handler: async ({ request, params, path }) => {
      const front = await lifecycle(request, path, params.userId);
      if (isFailure(front)) return front.error;
      const { user } = front;
      if (!user.sessions.some((session) => session.id === params.sessionId)) {
        return notFound(path, "Session not found");
      }
      // Ending a session that already ended is not an error, so an administrator can repeat the request.
      user.sessions = user.sessions.map((session) =>
        session.id === params.sessionId && session.active
          ? {
              ...session,
              active: false,
              endedAt: new Date().toISOString(),
              endReason: SESSION_END_REASONS.ADMIN_REVOKED,
            }
          : session,
      );
      return noContent();
    },
  },
  {
    method: HTTP_METHODS.GET,
    pattern: ROLE_GRANTS_API.LIST,
    handler: ({ request, query, path }) => {
      const auth = guard(request, path, PERMISSIONS.ROLE_GRANTS_MANAGE);
      if ("error" in auth) return auth.error;
      const subjectId = query.get(ROLE_GRANT_QUERY.SUBJECT_ID);
      const subjectType = query.get(ROLE_GRANT_QUERY.SUBJECT_TYPE);
      const grants = directory
        .flatMap((user) => user.grants)
        .filter(
          (grant) =>
            (!subjectId || grant.subjectId === subjectId) &&
            (!subjectType || grant.subjectType === subjectType),
        )
        .toSorted((a, b) => a.id - b.id);
      const body: RoleGrantPage = pageOfItems(grants, query);
      return json(body);
    },
  },
  {
    method: HTTP_METHODS.POST,
    pattern: ROLE_GRANTS_API.LIST,
    handler: async ({ request, path }) => {
      const auth = guard(request, path, PERMISSIONS.ROLE_GRANTS_MANAGE);
      if ("error" in auth) return auth.error;
      if (!request.headers.get(HTTP_HEADERS.IDEMPOTENCY_KEY)) return missingKey(path);
      const body = parseGrantRequest(await request.json().catch(() => null));
      if (!body) {
        return problem(
          path,
          HTTP_STATUS.UNPROCESSABLE_ENTITY,
          VALIDATION_FAILED,
          "Role, subject and scope are required.",
          PROBLEM_TYPES.VALIDATION,
        );
      }
      const user = directory.find((candidate) => candidate.id === body.subjectId);
      if (!user) {
        return problem(
          path,
          HTTP_STATUS.NOT_FOUND,
          ROLE_GRANT_ERRORS.GRANT_SUBJECT_NOT_FOUND,
          "Grant subject not found",
        );
      }
      if (user.type !== body.subjectType) {
        return problem(
          path,
          HTTP_STATUS.UNPROCESSABLE_ENTITY,
          ROLE_GRANT_ERRORS.INVALID_GRANT_SUBJECT,
          "Invalid grant subject",
          PROBLEM_TYPES.VALIDATION,
        );
      }
      if (!Object.values<string>(GRANTABLE_ROLES).includes(body.role)) {
        return notFound(path, "Role not defined");
      }
      const existing = user.grants.find(
        (grant) =>
          grant.role === body.role && grant.scopeType === body.scopeType && grant.scopeId === body.scopeId,
      );
      if (existing) return json(existing, HTTP_STATUS.CREATED);
      const created: RoleGrant = {
        ...grantOf(body.role, user),
        scopeType: body.scopeType,
        scopeId: body.scopeId,
        grantedAt: new Date().toISOString(),
        grantedBy: auth.user.id,
        expiresAt: body.expiresAt,
      };
      user.grants.push(created);
      return json(created, HTTP_STATUS.CREATED);
    },
  },
  {
    method: HTTP_METHODS.DELETE,
    pattern: ROLE_GRANTS_API.ITEM,
    handler: ({ request, params, path }) => {
      const auth = guard(request, path, PERMISSIONS.ROLE_GRANTS_MANAGE);
      if ("error" in auth) return auth.error;
      const holder = directory.find((user) =>
        user.grants.some((grant) => String(grant.id) === params.grantId),
      );
      const grant = holder?.grants.find((candidate) => String(candidate.id) === params.grantId);
      if (!holder || !grant) {
        return problem(
          path,
          HTTP_STATUS.NOT_FOUND,
          ROLE_GRANT_ERRORS.ROLE_GRANT_NOT_FOUND,
          "Role grant not found",
        );
      }
      if (grant.role === PLATFORM_ADMIN && isLastAdmin(holder)) {
        return problem(
          path,
          HTTP_STATUS.CONFLICT,
          ADMIN_USER_ERRORS.LAST_ADMIN_ACCOUNT,
          "This is the last active account that can manage users",
        );
      }
      holder.grants = holder.grants.filter((candidate) => candidate.id !== grant.id);
      return noContent();
    },
  },
];
