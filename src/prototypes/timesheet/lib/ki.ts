export interface KiOption {
  id: string;
  objective: string;
  objectiveZh: string;
  keyResult: string;
  keyResultZh: string;
  title: string;
  titleZh: string;
}

/** 原型数据：用一个固定集合演示 O → KR → KI 的单选与搜索。 */
export const KI_OPTIONS: KiOption[] = [
  {
    id: 'ki-settlement-automation',
    objective: 'Improve global delivery efficiency',
    objectiveZh: '提升全球交付效率',
    keyResult: 'Automate 80% of recurring delivery checkpoints',
    keyResultZh: '关键交付节点自动化覆盖率达到 80%',
    title: 'Settlement batch automation',
    titleZh: '结算批处理自动化',
  },
  {
    id: 'ki-timesheet-validation',
    objective: 'Improve global delivery efficiency',
    objectiveZh: '提升全球交付效率',
    keyResult: 'Reduce manual rework in key workflows by 30%',
    keyResultZh: '关键流程人工返工减少 30%',
    title: 'Automated timesheet validation',
    titleZh: '工时异常自动校验',
  },
  {
    id: 'ki-resource-visibility',
    objective: 'Make resource investment visible',
    objectiveZh: '建立资源投入可视化',
    keyResult: 'Publish weekly team investment and delivery views',
    keyResultZh: '每周输出团队投入与交付视图',
    title: 'KI / OKR resource view',
    titleZh: 'KI / OKR 资源投入视图',
  },
  {
    id: 'ki-delivery-risk',
    objective: 'Make resource investment visible',
    objectiveZh: '建立资源投入可视化',
    keyResult: 'Surface delivery risks before the weekly review',
    keyResultZh: '在周会前识别交付风险',
    title: 'Delivery risk dashboard',
    titleZh: '交付风险预警看板',
  },
  {
    id: 'ki-monthly-close',
    objective: 'Raise finance delivery quality',
    objectiveZh: '提升财务交付质量',
    keyResult: 'Close every monthly ledger within three workdays',
    keyResultZh: '月度账务在 3 个工作日内关账',
    title: 'Monthly close evidence archive',
    titleZh: '月结凭证自动归档',
  },
  {
    id: 'ki-standard-template',
    objective: 'Raise finance delivery quality',
    objectiveZh: '提升财务交付质量',
    keyResult: 'Standardize hand-offs for every new client launch',
    keyResultZh: '新客户上线交接实现标准化',
    title: 'Client launch standard template',
    titleZh: '客户上线标准化模板',
  },
];

export function findKi(id: string): KiOption | undefined {
  return KI_OPTIONS.find((option) => option.id === id);
}
