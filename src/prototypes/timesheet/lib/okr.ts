export const NO_KR_ID = '__no_kr__';

export interface OkrObjective {
  id: string;
  month: string;
  code: string;
  title: string;
  owner: string;
  partner: string;
}

export interface OkrKeyInitiative {
  id: string;
  month: string;
  code: string;
  title: string;
  owner: string;
  partner: string;
}

export interface OkrKeyResult {
  id: string;
  month: string;
  code: string;
  title: string;
  kiId: string;
  owner: string;
  partner: string;
}

export interface ObjectiveKeyResultLink {
  objectiveId: string;
  keyResultId: string;
}

export interface OkrState {
  objectives: OkrObjective[];
  keyInitiatives: OkrKeyInitiative[];
  keyResults: OkrKeyResult[];
  objectiveKeyResultLinks: ObjectiveKeyResultLink[];
}

export interface OkrSnapshot {
  krId: string;
  krCode: string;
  krTitle: string;
  kiCode: string;
  kiTitle: string;
  objectiveCodes: string;
  objectiveTitles: string;
  owner: string;
  partner: string;
}

export interface KeyResultOption {
  id: string;
  code: string;
  title: string;
  label: string;
  owner: string;
  partner: string;
  kiCode: string;
  kiTitle: string;
  objectives: OkrObjective[];
  snapshot: OkrSnapshot;
}

export interface OkrImportRow {
  month: string;
  objectiveCode: string;
  objectiveTitle: string;
  krCode: string;
  krTitle: string;
  kiCode: string;
  kiTitle: string;
  owner: string;
  partner: string;
}

export interface OkrImportResult {
  ok: boolean;
  state: OkrState;
  errors: string[];
  summary: {
    month: string;
    objectives: number;
    keyInitiatives: number;
    keyResults: number;
    links: number;
  };
}

export const EMPTY_OKR_SNAPSHOT: OkrSnapshot = {
  krId: '',
  krCode: '',
  krTitle: '',
  kiCode: '',
  kiTitle: '',
  objectiveCodes: '',
  objectiveTitles: '',
  owner: '',
  partner: '',
};

export const NO_RELATION_OKR_SNAPSHOT: OkrSnapshot = {
  ...EMPTY_OKR_SNAPSHOT,
  krId: NO_KR_ID,
};

const DEC_OWNER = '演示管理员';
const DEC_PARTNER = 'Mock 一组负责人';
const JAN_PARTNER = 'Mock 二组负责人';

function id(prefix: string, month: string, code: string): string {
  return `${prefix}:${month}:${code.trim().toUpperCase()}`;
}

export function createInitialOkrState(): OkrState {
  const months = ['2026-12', '2027-01'] as const;
  const objectives: OkrObjective[] = [];
  const keyInitiatives: OkrKeyInitiative[] = [];
  const keyResults: OkrKeyResult[] = [];
  const objectiveKeyResultLinks: ObjectiveKeyResultLink[] = [];

  months.forEach((month) => {
    const isJanuary = month === '2027-01';
    const partner = isJanuary ? JAN_PARTNER : DEC_PARTNER;
    const objectiveSeeds = [
      ['O-UG-01', '提升 UG 放款规模'],
      ['O-DLX-02', '提升交付效率'],
      ['O-QA-03', '保持质量与风险稳定'],
    ] as const;
    const kiSeeds = [
      ['KI-UG-01', 'UG 核心场景增长'],
      ['KI-DLX-02', '交付流程提效'],
      ['KI-QA-03', '质量与风险控制'],
    ] as const;
    const krSeeds = [
      ['MTN1-01', isJanuary ? 'UG放款增长8%' : 'UG放款增长5%', 'KI-UG-01'],
      ['MTN1-02', isJanuary ? 'UG活跃借款人增长10%' : 'UG活跃借款人增长8%', 'KI-UG-01'],
      ['MTN2-01', isJanuary ? '交付周期缩短3天' : '交付周期缩短2天', 'KI-DLX-02'],
      ['MTN2-02', isJanuary ? '自动化检查覆盖率达到95%' : '自动化检查覆盖率达到90%', 'KI-DLX-02'],
      ['MTN3-01', '重大质量事故为0', 'KI-QA-03'],
    ] as const;

    objectiveSeeds.forEach(([code, title]) => {
      objectives.push({
        id: id('objective', month, code),
        month,
        code,
        title,
        owner: DEC_OWNER,
        partner,
      });
    });
    kiSeeds.forEach(([code, title]) => {
      keyInitiatives.push({
        id: id('ki', month, code),
        month,
        code,
        title,
        owner: DEC_OWNER,
        partner,
      });
    });
    krSeeds.forEach(([code, title, kiCode]) => {
      keyResults.push({
        id: id('kr', month, code),
        month,
        code,
        title,
        kiId: id('ki', month, kiCode),
        owner: DEC_OWNER,
        partner,
      });
    });

    const relationSeeds = [
      ['O-UG-01', 'MTN1-01'],
      ['O-QA-03', 'MTN1-01'],
      ['O-UG-01', 'MTN1-02'],
      ['O-DLX-02', 'MTN2-01'],
      ['O-DLX-02', 'MTN2-02'],
      ['O-QA-03', 'MTN2-02'],
      ['O-QA-03', 'MTN3-01'],
    ] as const;
    relationSeeds.forEach(([objectiveCode, krCode]) => {
      objectiveKeyResultLinks.push({
        objectiveId: id('objective', month, objectiveCode),
        keyResultId: id('kr', month, krCode),
      });
    });
  });

  return { objectives, keyInitiatives, keyResults, objectiveKeyResultLinks };
}

export function monthOfDate(dateKey: string): string {
  return dateKey.slice(0, 7);
}

export function keyResultLabel(result: Pick<OkrKeyResult, 'code' | 'title'>): string {
  return `${result.title}(${result.code})`;
}

export function objectivesForKeyResult(
  state: OkrState,
  keyResultId: string,
): OkrObjective[] {
  const objectiveIds = new Set(
    state.objectiveKeyResultLinks
      .filter((link) => link.keyResultId === keyResultId)
      .map((link) => link.objectiveId),
  );
  return state.objectives.filter((objective) => objectiveIds.has(objective.id));
}

export function keyInitiativeForKeyResult(
  state: OkrState,
  result: OkrKeyResult,
): OkrKeyInitiative | undefined {
  return state.keyInitiatives.find((initiative) => initiative.id === result.kiId);
}

export function snapshotForKeyResult(
  state: OkrState,
  result: OkrKeyResult,
): OkrSnapshot {
  const initiative = keyInitiativeForKeyResult(state, result);
  const objectives = objectivesForKeyResult(state, result.id);
  return {
    krId: result.id,
    krCode: result.code,
    krTitle: result.title,
    kiCode: initiative?.code ?? '',
    kiTitle: initiative?.title ?? '',
    objectiveCodes: objectives.map((objective) => objective.code).join(';'),
    objectiveTitles: objectives.map((objective) => objective.title).join(';'),
    owner: result.owner,
    partner: result.partner,
  };
}

export function keyResultOptionsForMonth(
  state: OkrState,
  month: string,
): KeyResultOption[] {
  return state.keyResults
    .filter((result) => result.month === month)
    .sort((left, right) => left.code.localeCompare(right.code, 'zh-CN'))
    .map((result) => {
      const initiative = keyInitiativeForKeyResult(state, result);
      const objectives = objectivesForKeyResult(state, result.id);
      return {
        id: result.id,
        code: result.code,
        title: result.title,
        label: keyResultLabel(result),
        owner: result.owner,
        partner: result.partner,
        kiCode: initiative?.code ?? '',
        kiTitle: initiative?.title ?? '',
        objectives,
        snapshot: snapshotForKeyResult(state, result),
      };
    });
}

export function objectiveSummary(objectives: OkrObjective[]): string {
  return objectives.map((objective) => `${objective.code} ${objective.title}`).join('；');
}

function parseDelimitedLine(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let current = '';
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"') {
      if (quoted && line[index + 1] === '"') {
        current += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (char === delimiter && !quoted) {
      cells.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  cells.push(current.trim());
  return cells;
}

function normalizeHeader(value: string): string {
  return value
    .replace(/^\ufeff/, '')
    .replace(/[\s_\-（）()]/g, '')
    .toLowerCase();
}

const HEADER_ALIASES: Record<keyof OkrImportRow, string[]> = {
  month: ['年月', '月份', 'month', 'monthkey'],
  objectiveCode: ['o编号', 'o编码', 'objectivecode', 'object', 'o'],
  objectiveTitle: ['o内容', 'o名称', 'objectivetitle', 'objectivetitle', 'objectivename'],
  krCode: ['kr编号', 'kr编码', 'krcode'],
  krTitle: ['kr内容', 'kr名称', 'krtitle', 'krname'],
  kiCode: ['ki编号', 'ki编码', 'kicode'],
  kiTitle: ['ki内容', 'ki名称', 'kititle', 'kiname'],
  owner: ['owner', '负责人', '所有者'],
  partner: ['partner', '协同人', '协作人'],
};

export function parseOkrTable(text: string): { rows: OkrImportRow[]; errors: string[] } {
  const errors: string[] = [];
  const lines = text
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length < 2) {
    return { rows: [], errors: ['配置表至少需要表头和一行数据。'] };
  }

  const delimiter = lines[0].includes('\t') ? '\t' : ',';
  const headers = parseDelimitedLine(lines[0], delimiter).map(normalizeHeader);
  const indexes = {} as Record<keyof OkrImportRow, number>;
  (Object.keys(HEADER_ALIASES) as Array<keyof OkrImportRow>).forEach((key) => {
    const aliases = HEADER_ALIASES[key].map(normalizeHeader);
    indexes[key] = headers.findIndex((header) => aliases.includes(header));
  });

  const missing = (Object.keys(indexes) as Array<keyof OkrImportRow>).filter(
    (key) => indexes[key] < 0,
  );
  if (missing.length > 0) {
    return {
      rows: [],
      errors: [
        `缺少列：${missing
          .map((key) => HEADER_ALIASES[key][0])
          .join('、')}。`,
      ],
    };
  }

  const rows: OkrImportRow[] = [];
  lines.slice(1).forEach((line, lineIndex) => {
    const cells = parseDelimitedLine(line, delimiter);
    const row = {} as OkrImportRow;
    (Object.keys(indexes) as Array<keyof OkrImportRow>).forEach((key) => {
      row[key] = (cells[indexes[key]] ?? '').trim();
    });
    const rowNumber = lineIndex + 2;
    if (!/^\d{4}-\d{2}$/.test(row.month)) {
      errors.push(`第 ${rowNumber} 行：年月必须为 YYYY-MM。`);
    }
    const blank = (Object.keys(row) as Array<keyof OkrImportRow>).find(
      (key) => !row[key],
    );
    if (blank) {
      errors.push(`第 ${rowNumber} 行：${HEADER_ALIASES[blank][0]}不能为空。`);
    }
    rows.push(row);
  });

  return { rows, errors };
}

interface ImportAggregate {
  month: string;
  objective: { code: string; title: string; owner: string; partner: string };
  keyResult: {
    code: string;
    title: string;
    kiCode: string;
    owner: string;
    partner: string;
  };
  keyInitiative: { code: string; title: string; owner: string; partner: string };
}

function aggregateImportRows(
  rows: OkrImportRow[],
  month: string,
): { aggregates: ImportAggregate[]; errors: string[] } {
  const errors: string[] = [];
  const aggregates: ImportAggregate[] = [];
  const byKey = new Map<string, ImportAggregate>();
  const objectiveTitles = new Map<string, string>();
  const kiTitles = new Map<string, string>();
  const krDefinitions = new Map<string, Omit<ImportAggregate['keyResult'], 'code'>>();

  rows.forEach((row, index) => {
    const rowNumber = index + 2;
    if (row.month !== month) {
      errors.push(`第 ${rowNumber} 行：本次只能导入 ${month}，实际为 ${row.month}。`);
      return;
    }

    const previousObjective = objectiveTitles.get(row.objectiveCode);
    if (previousObjective && previousObjective !== row.objectiveTitle) {
      errors.push(`O ${row.objectiveCode} 在同一月份出现了不同内容。`);
    }
    objectiveTitles.set(row.objectiveCode, row.objectiveTitle);

    const previousKi = kiTitles.get(row.kiCode);
    if (previousKi && previousKi !== row.kiTitle) {
      errors.push(`KI ${row.kiCode} 在同一月份出现了不同内容。`);
    }
    kiTitles.set(row.kiCode, row.kiTitle);

    const keyResultDefinition = {
      title: row.krTitle,
      kiCode: row.kiCode,
      owner: row.owner,
      partner: row.partner,
    };
    const previousKr = krDefinitions.get(row.krCode);
    if (
      previousKr &&
      (previousKr.title !== keyResultDefinition.title ||
        previousKr.kiCode !== keyResultDefinition.kiCode ||
        previousKr.owner !== keyResultDefinition.owner ||
        previousKr.partner !== keyResultDefinition.partner)
    ) {
      errors.push(`KR ${row.krCode} 在同一月份出现了冲突的 KI、内容或负责人。`);
    }
    krDefinitions.set(row.krCode, keyResultDefinition);

    const linkKey = `${row.objectiveCode}\u0000${row.krCode}`;
    if (byKey.has(linkKey)) return;
    const aggregate: ImportAggregate = {
      month,
      objective: {
        code: row.objectiveCode,
        title: row.objectiveTitle,
        owner: row.owner,
        partner: row.partner,
      },
      keyResult: { code: row.krCode, ...keyResultDefinition },
      keyInitiative: {
        code: row.kiCode,
        title: row.kiTitle,
        owner: row.owner,
        partner: row.partner,
      },
    };
    byKey.set(linkKey, aggregate);
    aggregates.push(aggregate);
  });

  return { aggregates, errors };
}

export function importOkrMonth(
  current: OkrState,
  text: string,
  month: string,
): OkrImportResult {
  const parsed = parseOkrTable(text);
  const aggregateResult = aggregateImportRows(parsed.rows, month);
  const errors = [...parsed.errors, ...aggregateResult.errors];
  if (errors.length > 0 || aggregateResult.aggregates.length === 0) {
    return {
      ok: false,
      state: current,
      errors: errors.length > 0 ? [...new Set(errors)] : ['没有可导入的数据。'],
      summary: { month, objectives: 0, keyInitiatives: 0, keyResults: 0, links: 0 },
    };
  }

  const oldObjectiveIds = new Set(
    current.objectives.filter((objective) => objective.month === month).map((objective) => objective.id),
  );
  const oldKrIds = new Set(
    current.keyResults.filter((result) => result.month === month).map((result) => result.id),
  );
  const next: OkrState = {
    objectives: current.objectives.filter((item) => item.month !== month),
    keyInitiatives: current.keyInitiatives.filter((item) => item.month !== month),
    keyResults: current.keyResults.filter((item) => item.month !== month),
    objectiveKeyResultLinks: current.objectiveKeyResultLinks.filter(
      (link) => !oldObjectiveIds.has(link.objectiveId) && !oldKrIds.has(link.keyResultId),
    ),
  };

  const objectiveByCode = new Map<string, OkrObjective>();
  const kiByCode = new Map<string, OkrKeyInitiative>();
  const krByCode = new Map<string, OkrKeyResult>();

  aggregateResult.aggregates.forEach((aggregate) => {
    if (!objectiveByCode.has(aggregate.objective.code)) {
      const objective: OkrObjective = {
        id: id('objective', month, aggregate.objective.code),
        month,
        ...aggregate.objective,
      };
      objectiveByCode.set(objective.code, objective);
      next.objectives.push(objective);
    }
    if (!kiByCode.has(aggregate.keyInitiative.code)) {
      const initiative: OkrKeyInitiative = {
        id: id('ki', month, aggregate.keyInitiative.code),
        month,
        ...aggregate.keyInitiative,
      };
      kiByCode.set(initiative.code, initiative);
      next.keyInitiatives.push(initiative);
    }
    if (!krByCode.has(aggregate.keyResult.code)) {
      const result: OkrKeyResult = {
        id: id('kr', month, aggregate.keyResult.code),
        month,
        code: aggregate.keyResult.code,
        title: aggregate.keyResult.title,
        kiId: id('ki', month, aggregate.keyResult.kiCode),
        owner: aggregate.keyResult.owner,
        partner: aggregate.keyResult.partner,
      };
      krByCode.set(result.code, result);
      next.keyResults.push(result);
    }
    const objective = objectiveByCode.get(aggregate.objective.code);
    const result = krByCode.get(aggregate.keyResult.code);
    if (
      objective &&
      result &&
      !next.objectiveKeyResultLinks.some(
        (link) => link.objectiveId === objective.id && link.keyResultId === result.id,
      )
    ) {
      next.objectiveKeyResultLinks.push({
        objectiveId: objective.id,
        keyResultId: result.id,
      });
    }
  });

  return {
    ok: true,
    state: next,
    errors: [],
    summary: {
      month,
      objectives: objectiveByCode.size,
      keyInitiatives: kiByCode.size,
      keyResults: krByCode.size,
      links: next.objectiveKeyResultLinks.filter(
        (link) =>
          next.keyResults.some((result) => result.id === link.keyResultId && result.month === month),
      ).length,
    },
  };
}

export function okrTemplate(month: string): string {
  const rows = [
    ['年月', 'O编号', 'O内容', 'KR编号', 'KR内容', 'KI编号', 'KI内容', 'Owner', 'Partner'],
    [
      month,
      'O-UG-01',
      '提升 UG 放款规模',
      'MTN1-01',
      'UG放款增长5%',
      'KI-UG-01',
      'UG 核心场景增长',
      DEC_OWNER,
      DEC_PARTNER,
    ],
    [
      month,
      'O-QA-03',
      '保持质量与风险稳定',
      'MTN1-01',
      'UG放款增长5%',
      'KI-UG-01',
      'UG 核心场景增长',
      DEC_OWNER,
      DEC_PARTNER,
    ],
  ];
  return rows
    .map((row) =>
      row
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(','),
    )
    .join('\n');
}
