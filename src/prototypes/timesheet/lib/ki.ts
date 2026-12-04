export type OkrKind = 'objective' | 'key_result' | 'key_initiative';

export interface OkrNode {
  id: string;
  kind: OkrKind;
  title: string;
  titleZh: string;
  parentId: string | null;
  active: boolean;
}

export interface KiOption {
  id: string;
  objective: string;
  objectiveZh: string;
  keyResult: string;
  keyResultZh: string;
  title: string;
  titleZh: string;
  active: boolean;
}

export const TEAM_DEPARTMENT_ID = 'delivery-ops-2';
export const TEAM_DEPARTMENT_NAME = '运营交付二组';

/** 原型配置：部门负责人可以维护 O、KR、KI；刷新页面后恢复初始数据。 */
export const INITIAL_OKR_NODES: OkrNode[] = [
  {
    id: 'objective-efficiency',
    kind: 'objective',
    title: 'Improve global delivery efficiency',
    titleZh: '提升全球交付效率',
    parentId: null,
    active: true,
  },
  {
    id: 'kr-delivery-automation',
    kind: 'key_result',
    title: 'Automate 80% of recurring delivery checkpoints',
    titleZh: '关键交付节点自动化覆盖率达到 80%',
    parentId: 'objective-efficiency',
    active: true,
  },
  {
    id: 'ki-settlement-automation',
    kind: 'key_initiative',
    title: 'Settlement batch automation',
    titleZh: '结算批处理自动化',
    parentId: 'kr-delivery-automation',
    active: true,
  },
  {
    id: 'ki-timesheet-validation',
    kind: 'key_initiative',
    title: 'Automated timesheet validation',
    titleZh: '工时异常自动校验',
    parentId: 'kr-delivery-automation',
    active: true,
  },
  {
    id: 'kr-reduce-rework',
    kind: 'key_result',
    title: 'Reduce manual rework in key workflows by 30%',
    titleZh: '关键流程人工返工减少 30%',
    parentId: 'objective-efficiency',
    active: true,
  },
  {
    id: 'ki-standard-checklist',
    kind: 'key_initiative',
    title: 'Standard delivery checklist',
    titleZh: '标准化交付检查清单',
    parentId: 'kr-reduce-rework',
    active: true,
  },
  {
    id: 'objective-visibility',
    kind: 'objective',
    title: 'Make resource investment visible',
    titleZh: '建立资源投入可视化',
    parentId: null,
    active: true,
  },
  {
    id: 'kr-weekly-investment',
    kind: 'key_result',
    title: 'Publish weekly team investment and delivery views',
    titleZh: '每周输出团队投入与交付视图',
    parentId: 'objective-visibility',
    active: true,
  },
  {
    id: 'ki-resource-visibility',
    kind: 'key_initiative',
    title: 'KI / OKR resource view',
    titleZh: 'KI / OKR 资源投入视图',
    parentId: 'kr-weekly-investment',
    active: true,
  },
  {
    id: 'ki-delivery-risk',
    kind: 'key_initiative',
    title: 'Delivery risk dashboard',
    titleZh: '交付风险预警看板',
    parentId: 'kr-weekly-investment',
    active: true,
  },
  {
    id: 'objective-quality',
    kind: 'objective',
    title: 'Raise finance delivery quality',
    titleZh: '提升财务交付质量',
    parentId: null,
    active: true,
  },
  {
    id: 'kr-fast-monthly-close',
    kind: 'key_result',
    title: 'Close every monthly ledger within three workdays',
    titleZh: '月度账务在 3 个工作日内关账',
    parentId: 'objective-quality',
    active: true,
  },
  {
    id: 'ki-monthly-close',
    kind: 'key_initiative',
    title: 'Monthly close evidence archive',
    titleZh: '月结凭证自动归档',
    parentId: 'kr-fast-monthly-close',
    active: true,
  },
  {
    id: 'ki-standard-template',
    kind: 'key_initiative',
    title: 'Client launch standard template',
    titleZh: '客户上线标准化模板',
    parentId: 'kr-fast-monthly-close',
    active: true,
  },
];

export function buildKiOptions(nodes: OkrNode[]): KiOption[] {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  return nodes
    .filter((node) => node.kind === 'key_initiative')
    .flatMap((node) => {
      const kr = node.parentId ? byId.get(node.parentId) : undefined;
      const objective = kr?.parentId ? byId.get(kr.parentId) : undefined;
      if (!kr || kr.kind !== 'key_result' || !objective || objective.kind !== 'objective') {
        return [];
      }
      return [
        {
          id: node.id,
          objective: objective.title,
          objectiveZh: objective.titleZh,
          keyResult: kr.title,
          keyResultZh: kr.titleZh,
          title: node.title,
          titleZh: node.titleZh,
          active: node.active && kr.active && objective.active,
        },
      ];
    });
}

export function orderedOkrNodes(nodes: OkrNode[]): OkrNode[] {
  const result: OkrNode[] = [];
  const roots = nodes.filter((node) => node.kind === 'objective');
  roots.forEach((objective) => {
    result.push(objective);
    nodes
      .filter((node) => node.kind === 'key_result' && node.parentId === objective.id)
      .forEach((kr) => {
        result.push(kr);
        result.push(
          ...nodes.filter(
            (node) => node.kind === 'key_initiative' && node.parentId === kr.id,
          ),
        );
      });
  });
  const included = new Set(result.map((node) => node.id));
  return [...result, ...nodes.filter((node) => !included.has(node.id))];
}
