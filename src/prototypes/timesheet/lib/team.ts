import { addDays, fromKey, startOfWeekMonday, toKey } from './date';
import { isWorkday } from './holidays';
import {
  leaderScopesAt,
  membersAt,
  type OrganizationState,
  type WecomUser,
} from './organization';

export interface TeamMember {
  id: string;
  name: string;
  employeeNo: string;
  department: string;
}

export interface ActivityTotal {
  code: string;
  businessLine: string;
  product: string;
  purpose: string;
  hours: number;
}

export type FillStatus = 'complete' | 'partial' | 'empty';

export interface DayFillStatus {
  date: string;
  status: FillStatus;
}

export interface TeamMemberWeek {
  member: TeamMember;
  activityTotals: ActivityTotal[];
  days: DayFillStatus[];
}

export interface TeamWeek {
  start: string;
  end: string;
  days: string[];
  scopeNames: string[];
  members: TeamMemberWeek[];
}

const DAILY_HOURS: Record<string, number[]> = {
  'user-3': [8, 8, 4, 8, 8],
  'user-4': [8, 6, 8, 0, 8],
  'user-5': [4, 8, 8, 8, 6],
  'user-6': [8, 8, 8, 8, 8],
  'user-8': [8, 8, 8, 8, 8],
  'user-9': [8, 4, 8, 8, 6],
  'user-10': [6, 8, 8, 8, 8],
};

const ACTIVITY_TOTALS: Record<string, Array<[string, number]>> = {
  'user-3': [
    ['DEMO-产品A-运营', 20],
    ['DEMO-产品B-交付', 16],
  ],
  'user-4': [
    ['DEMO-产品A-运营', 16],
    ['DEMO-产品C-支持', 8],
    ['DEMO-产品B-交付', 6],
  ],
  'user-5': [
    ['DEMO-产品A-运营', 12],
    ['DEMO-产品B-交付', 10],
    ['DEMO-产品C-支持', 12],
  ],
  'user-6': [
    ['DEMO-产品A-运营', 24],
    ['DEMO-产品B-交付', 16],
  ],
  'user-7': [
    ['DEMO-产品A-运营', 20],
    ['DEMO-产品C-支持', 12],
  ],
  'user-8': [
    ['DEMO-产品B-交付', 24],
    ['DEMO-产品C-支持', 16],
  ],
  'user-9': [
    ['DEMO-产品A-运营', 18],
    ['DEMO-产品B-交付', 16],
  ],
  'user-10': [
    ['DEMO-产品A-运营', 18],
    ['DEMO-产品C-支持', 20],
  ],
};

function statusForHours(hours: number): FillStatus {
  if (hours >= 8) return 'complete';
  return hours > 0 ? 'partial' : 'empty';
}

function activityTotal(code: string, hours: number): ActivityTotal {
  const [businessLine = code, product = '', purpose = ''] = code.split('-');
  return { code, businessLine, product, purpose, hours };
}

export function previousWeekStartKey(today = new Date()): string {
  return toKey(addDays(startOfWeekMonday(today), -7));
}

function teamMember(user: WecomUser, organization: OrganizationState): TeamMember {
  const department = organization.departments.find((item) => item.id === user.departmentId);
  return {
    id: user.id,
    name: user.name,
    employeeNo: user.employeeNo,
    department: department?.name ?? '未分配部门',
  };
}

export function buildPreviousWeek(
  organization: OrganizationState,
  leaderUserId: string,
  weekStartKey: string,
): TeamWeek {
  const start = fromKey(weekStartKey);
  const workdays = Array.from({ length: 7 }, (_, offset) => addDays(start, offset)).filter(
    (date) => isWorkday(date),
  );
  const days = workdays.map(toKey);
  const weekEnd = days[days.length - 1] ?? weekStartKey;
  const scopes = leaderScopesAt(organization, leaderUserId, weekEnd);
  const memberById = new Map<string, WecomUser>();
  scopes.forEach((scope) => {
    membersAt(organization, scope.id, weekEnd).forEach((user) => memberById.set(user.id, user));
  });
  return {
    start: days[0] ?? weekStartKey,
    end: weekEnd,
    days,
    scopeNames: scopes.map((scope) => scope.name),
    members: [...memberById.values()]
      .sort((left, right) => left.name.localeCompare(right.name, 'zh-CN'))
      .map((user) => {
        const hours = DAILY_HOURS[user.id] ?? [];
        return {
          member: teamMember(user, organization),
          activityTotals: (ACTIVITY_TOTALS[user.id] ?? []).map(([code, total]) =>
            activityTotal(code, total),
          ),
          days: days.map((date, index) => ({
            date,
            status: statusForHours(hours[index] ?? 0),
          })),
        };
      }),
  };
}
