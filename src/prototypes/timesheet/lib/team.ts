import { addDays, fromKey, startOfWeekMonday, toKey } from './date';
import { isWorkday } from './holidays';

export interface TeamMember {
  id: string;
  name: string;
  employeeNo: string;
  department: string;
}

export type TeamDayStatus = 'complete' | 'partial' | 'empty' | 'off';

export interface TeamDayCell {
  date: string;
  hours: number;
  targetHours: number;
  unlinkedHours: number;
  status: TeamDayStatus;
}

export interface TeamMemberWeek {
  member: TeamMember;
  days: TeamDayCell[];
  totalHours: number;
  unlinkedHours: number;
}

export const TEAM_MEMBERS: TeamMember[] = [
  { id: 'user-3', name: '陈晓', employeeNo: 'MG-0003', department: '运营交付二组' },
  { id: 'user-4', name: '李敏', employeeNo: 'MG-0004', department: '运营交付二组' },
  { id: 'user-5', name: '周晨', employeeNo: 'MG-0005', department: '结算支持组' },
  { id: 'user-6', name: '王峰', employeeNo: 'MG-0006', department: '运营交付二组' },
];

const PLANS = [
  [8, 8, 8, 8, 8],
  [8, 8, 6, 8, 8],
  [8, 0, 8, 8, 4],
  [6, 8, 8, 0, 8],
];

export function getWeekStartKey(date: Date): string {
  return toKey(startOfWeekMonday(date));
}

export function shiftWeek(weekStartKey: string, weeks: number): string {
  return toKey(addDays(fromKey(weekStartKey), weeks * 7));
}

export function buildTeamWeek(weekStartKey: string): TeamMemberWeek[] {
  const monday = fromKey(weekStartKey);
  const weekVariant = Math.abs(Math.floor(monday.getTime() / 604_800_000)) % PLANS.length;
  return TEAM_MEMBERS.map((member, memberIndex) => {
    let workdayIndex = 0;
    const days = Array.from({ length: 7 }, (_, offset) => {
      const date = addDays(monday, offset);
      const workday = isWorkday(date);
      if (!workday) {
        return {
          date: toKey(date),
          hours: 0,
          targetHours: 0,
          unlinkedHours: 0,
          status: 'off' as const,
        };
      }
      const plan = PLANS[(memberIndex + weekVariant) % PLANS.length];
      const hours = plan[workdayIndex % plan.length];
      workdayIndex += 1;
      const unlinkedHours =
        hours > 0 && (memberIndex + offset + weekVariant) % 4 === 0 ? Math.min(2, hours) : 0;
      return {
        date: toKey(date),
        hours,
        targetHours: 8,
        unlinkedHours,
        status: hours >= 8 ? ('complete' as const) : hours > 0 ? ('partial' as const) : ('empty' as const),
      };
    });
    return {
      member,
      days,
      totalHours: days.reduce((sum, day) => sum + day.hours, 0),
      unlinkedHours: days.reduce((sum, day) => sum + day.unlinkedHours, 0),
    };
  });
}
