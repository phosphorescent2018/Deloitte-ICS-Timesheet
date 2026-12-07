import { addDays, fromKey, startOfWeekMonday, toKey } from './date';
import { isWorkday } from './holidays';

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
  members: TeamMemberWeek[];
}

const MEMBERS: TeamMember[] = [
  { id: 'user-3', name: '陈晓', employeeNo: 'MG-0003', department: '运营交付二组' },
  { id: 'user-4', name: '李敏', employeeNo: 'MG-0004', department: '运营交付二组' },
  { id: 'user-5', name: '周晨', employeeNo: 'MG-0005', department: '结算支持组' },
  { id: 'user-6', name: '王峰', employeeNo: 'MG-0006', department: '运营交付二组' },
];

const DAILY_HOURS: Record<string, number[]> = {
  'user-3': [8, 8, 4, 8, 8],
  'user-4': [8, 6, 8, 0, 8],
  'user-5': [4, 8, 8, 8, 6],
  'user-6': [8, 8, 8, 8, 8],
};

const ACTIVITY_TOTALS: Record<string, Array<[string, number]>> = {
  'user-3': [
    ['UG-OD-运营', 20],
    ['CDI-BL-交付', 16],
  ],
  'user-4': [
    ['UG-AirtimeLending-运营', 16],
    ['GH-OD-运营', 8],
    ['CDI-BL-交付', 6],
  ],
  'user-5': [
    ['UG-OD-运营', 12],
    ['UG-OD-交付', 10],
    ['GH-OD-运营', 12],
  ],
  'user-6': [
    ['CDI-OD-运营', 24],
    ['CDI-BL-交付', 16],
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

export function buildPreviousWeek(weekStartKey: string): TeamWeek {
  const start = fromKey(weekStartKey);
  const workdays = Array.from({ length: 7 }, (_, offset) => addDays(start, offset)).filter(
    (date) => isWorkday(date),
  );
  const days = workdays.map(toKey);
  return {
    start: days[0] ?? weekStartKey,
    end: days[days.length - 1] ?? weekStartKey,
    days,
    members: MEMBERS.map((member) => {
      const hours = DAILY_HOURS[member.id] ?? [];
      return {
        member,
        activityTotals: (ACTIVITY_TOTALS[member.id] ?? []).map(([code, total]) =>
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
