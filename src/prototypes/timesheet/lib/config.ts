import { LOCATIONS, type LocationOption } from './catalog';

export type ActivityCategory = string;

export interface ActivityCode {
  /** 业务线-产品-业务阶段，例如 UG-OD-运营 */
  code: string;
  /** 产品 · 阶段（英文） */
  name: string;
  /** 产品 · 阶段（中文） */
  nameZh: string;
  /** 业务线 */
  client: string;
  clientZh: string;
  category: ActivityCategory;
  product: string;
  stage: string;
  description: string;
  descriptionZh: string;
}

export type AlertType =
  | 'missing_days'
  | 'missing_today'
  | 'under_target_days'
  | 'monthly_low_completion';

export interface AlertRuleConfig {
  type: AlertType;
  enabled: boolean;
  threshold: number;
}

export interface AlertConfig {
  /** 邮件通知总开关 */
  emailEnabled: boolean;
  /** 企业微信应用消息总开关 */
  wecomEnabled: boolean;
  rules: AlertRuleConfig[];
}

export interface AdminConfig {
  businessLines: string[];
  products: string[];
  stages: string[];
  excludedCodes: string[];
  locations: LocationOption[];
  /** 可补填最近 N 个自然日，0 = 仅今天；跨月始终锁定 */
  backfillDays: number;
  alerts: AlertConfig;
}

export const DEFAULT_ALERT_RULES: AlertRuleConfig[] = [
  { type: 'missing_days', enabled: true, threshold: 3 },
  { type: 'missing_today', enabled: false, threshold: 0 },
  { type: 'under_target_days', enabled: false, threshold: 3 },
  { type: 'monthly_low_completion', enabled: false, threshold: 60 },
];

export const DEFAULT_CONFIG: AdminConfig = {
  businessLines: ['UG', 'CDI', 'GH', 'cebuana'],
  products: ['OD', 'AirtimeLending', 'BL'],
  stages: ['运营', '交付'],
  excludedCodes: [],
  locations: LOCATIONS.map((location) => ({ ...location })),
  backfillDays: 5,
  alerts: {
    emailEnabled: true,
    wecomEnabled: true,
    rules: DEFAULT_ALERT_RULES.map((rule) => ({ ...rule })),
  },
};

const CONFIG_KEY = 'deloitte-ics-config.v1';

const STAGE_EN: Record<string, string> = {
  运营: 'Operations',
  交付: 'Delivery',
};

export function loadConfig(): AdminConfig {
  // 刷新即重置：每次进入都使用默认配置，不读取本地历史。
  return {
    businessLines: [...DEFAULT_CONFIG.businessLines],
    products: [...DEFAULT_CONFIG.products],
    stages: [...DEFAULT_CONFIG.stages],
    excludedCodes: [...DEFAULT_CONFIG.excludedCodes],
    locations: DEFAULT_CONFIG.locations.map((location) => ({ ...location })),
    backfillDays: DEFAULT_CONFIG.backfillDays,
    alerts: {
      emailEnabled: DEFAULT_CONFIG.alerts.emailEnabled,
      wecomEnabled: DEFAULT_CONFIG.alerts.wecomEnabled,
      rules: DEFAULT_CONFIG.alerts.rules.map((rule) => ({ ...rule })),
    },
  };
}

export function saveConfig(config: AdminConfig): void {
  try {
    window.localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
  } catch {
    // 忽略隐私模式下的写入失败
  }
}

export function buildActivities(config: AdminConfig): ActivityCode[] {
  const excluded = new Set(config.excludedCodes);
  return config.businessLines.flatMap((line) =>
    config.products.flatMap((product) =>
      config.stages.map((stage) => ({
        code: `${line}-${product}-${stage}`,
        name: `${product} · ${STAGE_EN[stage] ?? stage}`,
        nameZh: `${product} · ${stage}`,
        client: line,
        clientZh: line,
        category: line,
        product,
        stage,
        description: `Business line ${line} / product ${product} / stage ${STAGE_EN[stage] ?? stage}.`,
        descriptionZh: `业务线 ${line} / 产品 ${product} / 投入目的 ${stage}。`,
      })),
    ),
  ).filter((activity) => !excluded.has(activity.code));
}

export function findActivity(activities: ActivityCode[], code: string): ActivityCode | undefined {
  return activities.find((item) => item.code === code);
}
