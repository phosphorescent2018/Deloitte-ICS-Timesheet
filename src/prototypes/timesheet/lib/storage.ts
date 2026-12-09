import { DEFAULT_LOCATION } from './catalog';
import { addDays, toKey } from './date';
import { isWorkday } from './holidays';
import type { AppState, DayRecord } from './model';
import { createLine } from './model';
import {
  createInitialOkrState,
  keyResultOptionsForMonth,
  NO_RELATION_OKR_SNAPSHOT,
  type OkrState,
} from './okr';

const STORAGE_KEY = 'deloitte-ics-timesheet.v3';

interface SeedLine {
  code: string;
  hours: number;
  remark?: string;
  sourceType?: 'manual' | 'leave_sync';
  krCode?: string;
}

/** 生成一份「本周已填」的演示数据，首屏即接近真实截图的状态。 */
export function seedState(okr: OkrState = createInitialOkrState()): AppState {
  const plan: SeedLine[][] = [
    [
      {
        code: 'Leave',
        hours: 8,
        remark: '工时系统自动添加',
        sourceType: 'leave_sync',
      },
    ],
    [
      { code: 'UG-OD-运营', hours: 4, krCode: 'MTN1-01' },
      { code: 'UG-OD-交付', hours: 4, krCode: 'MTN2-01' },
    ],
    [
      {
        code: 'CDI-OD-运营',
        hours: 8,
        remark: 'Billing batch #2410-03',
        krCode: 'MTN3-01',
      },
    ],
  ];

  const days: Record<string, DayRecord> = {};
  let planIndex = 0;
  const today = new Date();

  for (let offset = 1; offset <= 12; offset += 1) {
    const date = addDays(today, -offset);
    if (!isWorkday(date)) continue;
    if (date.getMonth() !== today.getMonth() || date.getFullYear() !== today.getFullYear()) continue;
    const lines = plan[planIndex % plan.length];
    planIndex += 1;
    const key = toKey(date);
    const keyResultOptions = keyResultOptionsForMonth(okr, key.slice(0, 7));
    const savedAt = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      18,
      30,
    ).toISOString();
    days[key] = {
      date: key,
      location: DEFAULT_LOCATION,
      target: 8,
      savedAt,
      lines: lines.map((line) => ({
        ...createLine(line.code),
        ...(line.krCode
          ? keyResultOptions.find((option) => option.code === line.krCode)?.snapshot ?? {}
          : NO_RELATION_OKR_SNAPSHOT),
        hours: line.hours,
        remark: line.remark ?? '',
        sourceType: line.sourceType ?? 'manual',
      })),
    };
    if (planIndex >= 2) break;
  }

  return { version: 1, days, defaultLocation: DEFAULT_LOCATION, defaultTarget: 8 };
}

/** 刷新即重置：每次加载都使用全新的演示数据，不读取本地历史。 */
export function loadState(okr: OkrState = createInitialOkrState()): AppState {
  return seedState(okr);
}

export function persist(state: AppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // 隐私模式 / 配额不足时静默失败，原型仍可继续使用
  }
}
