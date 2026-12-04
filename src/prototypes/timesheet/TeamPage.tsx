import { useEffect, useMemo, useState } from 'react';
import { useI18n } from './i18n';
import { addDays, fromKey } from './lib/date';
import {
  TEAM_DEPARTMENT_NAME,
  type OkrKind,
  type OkrNode,
  orderedOkrNodes,
} from './lib/ki';
import {
  buildTeamWeek,
  getWeekStartKey,
  shiftWeek,
  type TeamDayStatus,
} from './lib/team';
import { Icon } from './ui';

interface Props {
  nodes: OkrNode[];
  onChange: (nodes: OkrNode[]) => void;
}

const WEEKDAYS = {
  zh: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
  en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
};

const STATUS_COPY: Record<TeamDayStatus, { zh: string; en: string }> = {
  complete: { zh: '已完成', en: 'Complete' },
  partial: { zh: '部分填写', en: 'Partial' },
  empty: { zh: '未填写', en: 'Missing' },
  off: { zh: '非工作日', en: 'Off' },
};

function rangeLabel(weekStart: string, lang: 'zh' | 'en'): string {
  const start = fromKey(weekStart);
  const end = addDays(start, 6);
  if (lang === 'zh') {
    return `${start.getMonth() + 1}月${start.getDate()}日 – ${end.getMonth() + 1}月${end.getDate()}日`;
  }
  const formatter = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
  return `${formatter.format(start)} – ${formatter.format(end)}`;
}

function shortDay(dateKey: string): string {
  const date = fromKey(dateKey);
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

export default function TeamPage({ nodes, onChange }: Props) {
  const { lang } = useI18n();
  const currentWeekStart = getWeekStartKey(new Date());
  const [weekStart, setWeekStart] = useState(currentWeekStart);
  const [kind, setKind] = useState<OkrKind>('key_result');
  const [parentId, setParentId] = useState('');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');

  const weekData = useMemo(() => buildTeamWeek(weekStart), [weekStart]);
  const orderedNodes = useMemo(() => orderedOkrNodes(nodes), [nodes]);
  const totalHours = weekData.reduce((sum, member) => sum + member.totalHours, 0);
  const unlinkedHours = weekData.reduce((sum, member) => sum + member.unlinkedHours, 0);
  const canGoNext = weekStart < currentWeekStart;

  const parentKind: OkrKind | null =
    kind === 'key_result' ? 'objective' : kind === 'key_initiative' ? 'key_result' : null;
  const parentOptions = nodes.filter(
    (node) => node.kind === parentKind && node.active,
  );

  useEffect(() => {
    if (!parentKind) {
      setParentId('');
      return;
    }
    setParentId((current) =>
      parentOptions.some((node) => node.id === current)
        ? current
        : parentOptions[0]?.id ?? '',
    );
  }, [kind, nodes]);

  const setFeedback = (ok: boolean, text: string) => {
    setMessage({ ok, text });
  };

  const addNode = () => {
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setFeedback(false, lang === 'zh' ? '请输入名称。' : 'Enter a title.');
      return;
    }
    if (parentKind && !parentId) {
      setFeedback(false, lang === 'zh' ? '请先配置上级节点。' : 'Configure a parent node first.');
      return;
    }
    const duplicate = nodes.some(
      (node) =>
        node.kind === kind &&
        node.parentId === (parentKind ? parentId : null) &&
        node.title.trim().toLowerCase() === cleanTitle.toLowerCase(),
    );
    if (duplicate) {
      setFeedback(false, lang === 'zh' ? '同一层级已有同名节点。' : 'A sibling with this title already exists.');
      return;
    }
    onChange([
      ...nodes,
      {
        id: `${kind}-${Date.now().toString(36)}`,
        kind,
        title: cleanTitle,
        titleZh: cleanTitle,
        parentId: parentKind ? parentId : null,
        active: true,
      },
    ]);
    setTitle('');
    setFeedback(true, lang === 'zh' ? '已添加并启用。' : 'Added and enabled.');
  };

  const toggleNode = (id: string) => {
    onChange(nodes.map((node) => (node.id === id ? { ...node, active: !node.active } : node)));
    setFeedback(
      true,
      lang === 'zh' ? '节点状态已更新。' : 'Node status updated.',
    );
  };

  const beginRename = (node: OkrNode) => {
    setEditingId(node.id);
    setEditingTitle(lang === 'zh' ? node.titleZh : node.title);
    setMessage(null);
  };

  const saveRename = (node: OkrNode) => {
    const cleanTitle = editingTitle.trim();
    if (!cleanTitle) {
      setFeedback(false, lang === 'zh' ? '名称不能为空。' : 'Title cannot be empty.');
      return;
    }
    const duplicate = nodes.some(
      (candidate) =>
        candidate.id !== node.id &&
        candidate.kind === node.kind &&
        candidate.parentId === node.parentId &&
        candidate.title.trim().toLowerCase() === cleanTitle.toLowerCase(),
    );
    if (duplicate) {
      setFeedback(false, lang === 'zh' ? '同一层级已有同名节点。' : 'A sibling with this title already exists.');
      return;
    }
    onChange(
      nodes.map((candidate) =>
        candidate.id === node.id
          ? { ...candidate, title: cleanTitle, titleZh: cleanTitle }
          : candidate,
      ),
    );
    setEditingId(null);
    setEditingTitle('');
    setFeedback(true, lang === 'zh' ? '名称已更新。' : 'Title updated.');
  };

  return (
    <main className="team-page">
      <div className="team-page-inner">
        <header className="team-hero">
          <div className="team-heading">
            <span className="team-scope-dot" aria-hidden="true" />
            <div>
              <h1>{lang === 'zh' ? '团队工时与 OKR' : 'Team hours and OKR'}</h1>
              <p>
                {lang === 'zh'
                  ? '仅查看运营交付二组及子部门，数据为原型 mock。'
                  : 'Only the delivery operations team and its subtree is shown. Prototype data.'}
              </p>
            </div>
          </div>

          <div className="team-week-nav" aria-label={lang === 'zh' ? '选择周' : 'Select week'}>
            <button
              type="button"
              className="team-week-arrow"
              onClick={() => setWeekStart((current) => shiftWeek(current, -1))}
            >
              <Icon.ChevronLeft size={15} />
              <span>{lang === 'zh' ? '上一周' : 'Previous'}</span>
            </button>
            <strong>{rangeLabel(weekStart, lang)}</strong>
            <button
              type="button"
              className="team-week-arrow"
              disabled={!canGoNext}
              onClick={() => setWeekStart((current) => shiftWeek(current, 1))}
            >
              <span>{lang === 'zh' ? '下一周' : 'Next'}</span>
              <Icon.ChevronRight size={15} />
            </button>
            {weekStart !== currentWeekStart ? (
              <button
                type="button"
                className="team-week-today"
                onClick={() => setWeekStart(currentWeekStart)}
              >
                {lang === 'zh' ? '回到本周' : 'This week'}
              </button>
            ) : null}
          </div>
        </header>

        <section className="team-summary" aria-label={lang === 'zh' ? '团队汇总' : 'Team summary'}>
          <div className="team-summary-scope">
            <span>{lang === 'zh' ? '当前范围' : 'Scope'}</span>
            <strong>{TEAM_DEPARTMENT_NAME}</strong>
            <small>{lang === 'zh' ? '含子部门' : 'Includes subteams'}</small>
          </div>
          <div className="team-summary-item">
            <span>{lang === 'zh' ? '组员' : 'Members'}</span>
            <strong>{weekData.length}</strong>
          </div>
          <div className="team-summary-item">
            <span>{lang === 'zh' ? '当周工时' : 'Week hours'}</span>
            <strong>{totalHours.toFixed(1)}h</strong>
          </div>
          <div className="team-summary-item is-warning">
            <span>{lang === 'zh' ? '未关联 KI' : 'Without KI'}</span>
            <strong>{unlinkedHours.toFixed(1)}h</strong>
          </div>
        </section>

        <section className="card team-week-card">
          <div className="team-section-head">
            <div>
              <h2>{lang === 'zh' ? '组员工时填写情况' : 'Team submission status'}</h2>
              <p>{lang === 'zh' ? '查看每天是否填写、实际工时及未关联 KI 的工时。' : 'Daily status, actual hours, and time without a KI.'}</p>
            </div>
            <div className="team-legend" aria-label={lang === 'zh' ? '状态图例' : 'Status legend'}>
              {(['complete', 'partial', 'empty', 'off'] as TeamDayStatus[]).map((status) => (
                <span key={status}>
                  <i className={`is-${status}`} />
                  {STATUS_COPY[status][lang]}
                </span>
              ))}
            </div>
          </div>

          <div className="team-week-wrap">
            <table className="team-week-table">
              <thead>
                <tr>
                  <th>{lang === 'zh' ? '组员' : 'Member'}</th>
                  {WEEKDAYS[lang].map((label, index) => (
                    <th key={label}>
                      <span>{label}</span>
                      <small>{shortDay(weekData[0]?.days[index]?.date ?? weekStart)}</small>
                    </th>
                  ))}
                  <th>{lang === 'zh' ? '合计' : 'Total'}</th>
                  <th>{lang === 'zh' ? '未关联 KI' : 'No KI'}</th>
                </tr>
              </thead>
              <tbody>
                {weekData.map((member) => (
                  <tr key={member.member.id}>
                    <td>
                      <div className="team-member">
                        <span className="team-member-avatar">{member.member.name.slice(0, 1)}</span>
                        <span>
                          <strong>{member.member.name}</strong>
                          <small>{member.member.department}</small>
                        </span>
                      </div>
                    </td>
                    {member.days.map((day) => (
                      <td key={day.date}>
                        <span
                          className={`team-day-cell is-${day.status}`}
                          title={`${shortDay(day.date)} · ${STATUS_COPY[day.status][lang]}`}
                        >
                          <i aria-hidden="true" />
                          <strong>{day.status === 'off' ? '—' : day.hours ? `${day.hours}h` : '0h'}</strong>
                        </span>
                      </td>
                    ))}
                    <td className="team-total-cell">{member.totalHours.toFixed(1)}h</td>
                    <td className={member.unlinkedHours > 0 ? 'team-unlinked is-warning' : 'team-unlinked'}>
                      {member.unlinkedHours.toFixed(1)}h
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card team-config-card">
          <div className="team-section-head">
            <div>
              <h2>{lang === 'zh' ? 'OKR / KR / KI 配置' : 'OKR / KR / KI configuration'}</h2>
              <p>
                {lang === 'zh'
                  ? '员工只选择 KI；新增、重命名或停用后会同步到工时填报的 KI 选项。'
                  : 'Employees select KI only. Changes update the KI choices in the editor.'}
              </p>
            </div>
            <span className="team-config-scope">{TEAM_DEPARTMENT_NAME}</span>
          </div>

          <div className="team-config-grid">
            <div className="okr-editor">
              <div className="okr-editor-head">
                <strong>{lang === 'zh' ? '新增节点' : 'Add node'}</strong>
                <span>{lang === 'zh' ? '默认启用' : 'Enabled by default'}</span>
              </div>
              <label>
                <span>{lang === 'zh' ? '层级' : 'Level'}</span>
                <select
                  className="input"
                  value={kind}
                  onChange={(event) => setKind(event.target.value as OkrKind)}
                >
                  <option value="objective">{lang === 'zh' ? 'Objective（O）' : 'Objective'}</option>
                  <option value="key_result">{lang === 'zh' ? 'Key Result（KR）' : 'Key Result'}</option>
                  <option value="key_initiative">{lang === 'zh' ? 'Key Initiative（KI）' : 'Key Initiative'}</option>
                </select>
              </label>
              <label>
                <span>{lang === 'zh' ? '上级节点' : 'Parent'}</span>
                <select
                  className="input"
                  value={parentKind ? parentId : ''}
                  disabled={!parentKind}
                  onChange={(event) => setParentId(event.target.value)}
                >
                  {!parentKind ? <option value="">{lang === 'zh' ? '无' : 'None'}</option> : null}
                  {parentOptions.map((node) => (
                    <option key={node.id} value={node.id}>
                      {lang === 'zh' ? node.titleZh : node.title}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span>{lang === 'zh' ? '名称' : 'Title'}</span>
                <input
                  className="input"
                  value={title}
                  maxLength={200}
                  placeholder={lang === 'zh' ? '输入节点名称' : 'Enter a title'}
                  onChange={(event) => setTitle(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') addNode();
                  }}
                />
              </label>
              <button type="button" className="btn btn-brand okr-add-button" onClick={addNode}>
                <Icon.Plus size={15} />
                {lang === 'zh' ? '添加节点' : 'Add node'}
              </button>
              {message ? (
                <p className={`okr-message${message.ok ? ' is-ok' : ' is-error'}`} role="status">
                  {message.text}
                </p>
              ) : null}
            </div>

            <div className="okr-tree">
              {orderedNodes.map((node) => {
                const parent = node.parentId
                  ? nodes.find((candidate) => candidate.id === node.parentId)
                  : null;
                const label = node.kind === 'objective' ? 'O' : node.kind === 'key_result' ? 'KR' : 'KI';
                return (
                  <div
                    key={node.id}
                    className={`okr-row is-${node.kind}${node.active ? '' : ' is-inactive'}`}
                  >
                    <span className="okr-level">{label}</span>
                    <div className="okr-row-copy">
                      {editingId === node.id ? (
                        <input
                          className="input okr-rename-input"
                          value={editingTitle}
                          autoFocus
                          onChange={(event) => setEditingTitle(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter') saveRename(node);
                            if (event.key === 'Escape') setEditingId(null);
                          }}
                        />
                      ) : (
                        <strong>{lang === 'zh' ? node.titleZh : node.title}</strong>
                      )}
                      <small>
                        {!node.active
                          ? lang === 'zh'
                            ? '已停用'
                            : 'Inactive'
                          : parent
                            ? `${lang === 'zh' ? '上级' : 'Parent'} · ${lang === 'zh' ? parent.titleZh : parent.title}`
                            : lang === 'zh'
                              ? '顶级目标'
                              : 'Root objective'}
                      </small>
                    </div>
                    <div className="okr-row-actions">
                      {editingId === node.id ? (
                        <>
                          <button type="button" className="text-btn" onClick={() => saveRename(node)}>
                            {lang === 'zh' ? '保存' : 'Save'}
                          </button>
                          <button type="button" className="text-btn is-muted" onClick={() => setEditingId(null)}>
                            {lang === 'zh' ? '取消' : 'Cancel'}
                          </button>
                        </>
                      ) : (
                        <>
                          <button type="button" className="text-btn" onClick={() => beginRename(node)}>
                            {lang === 'zh' ? '重命名' : 'Rename'}
                          </button>
                          <button type="button" className="text-btn" onClick={() => toggleNode(node.id)}>
                            {node.active
                              ? lang === 'zh'
                                ? '停用'
                                : 'Disable'
                              : lang === 'zh'
                                ? '启用'
                                : 'Enable'}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
