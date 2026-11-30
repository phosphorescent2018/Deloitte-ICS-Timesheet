export interface RequirementOption {
  id: string;
  title: string;
}

export const REQUIREMENTS: RequirementOption[] = [
  { id: 'REQ-2026-1101', title: 'Mindigital 工时系统正式上线与推广' },
  { id: 'REQ-2026-1102', title: '企业微信请假自动同步 Leave' },
  { id: 'REQ-2026-1103', title: 'GDC 月度工时分析与管理看板' },
  { id: 'REQ-2026-1104', title: 'Cebuana 业务线工时口径梳理' },
  { id: 'REQ-2026-1105', title: '交付运营项目工时复盘' },
  { id: 'REQ-2026-1106', title: 'Timesheet 开放接口与只读密钥' },
  { id: 'REQ-2026-1107', title: '部门员工花名册与岗位映射' },
  { id: 'REQ-2026-1108', title: '工时补填企业微信审批优化' },
];
