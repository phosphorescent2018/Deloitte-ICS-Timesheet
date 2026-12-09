import { useMemo, useState } from 'react';
import FeedbackWordCloud from './FeedbackWordCloud';
import OkrPanel from './OkrPanel';
import OrganizationPanel from './OrganizationPanel';
import type { AdminConfig } from './lib/config';
import { buildActivities } from './lib/config';
import type { DayRecord } from './lib/model';
import type { FeedbackItem } from './lib/feedback';
import type { AppUser, UserRole } from './lib/users';
import type { OrganizationState } from './lib/organization';
import { NO_KR_ID, type OkrState } from './lib/okr';
import { Icon, Modal } from './ui';

type AdminTab =
  | 'config'
  | 'okr'
  | 'organization'
  | 'roster'
  | 'export'
  | 'feedback'
  | 'api_keys';

interface Props {
  users: AppUser[];
  config: AdminConfig;
  days: Record<string, DayRecord>;
  year: number;
  month: number;
  feedback: FeedbackItem[];
  organization: OrganizationState;
  okr: OkrState;
  onUsersChange: (users: AppUser[]) => void;
  onConfigChange: (config: AdminConfig) => void;
  onFeedbackChange: (feedback: FeedbackItem[]) => void;
  onOrganizationChange: (organization: OrganizationState) => void;
  onOkrChange: (okr: OkrState) => void;
}

interface ApiKeyRow {
  id: string;
  name: string;
  prefix: string;
  creator: string;
  createdAt: string;
  lastUsed: string;
  calls: number;
}

const TAB_LABELS: Array<[AdminTab, string]> = [
  ['config', '基础配置'],
  ['okr', 'OKR 配置'],
  ['organization', '组织与权限'],
  ['roster', '部门员工花名册'],
  ['export', '数据导出'],
  ['feedback', '匿名反馈'],
  ['api_keys', '接口密钥'],
];

function csvDownload(name: string, headers: string[], rows: Array<Array<string | number>>) {
  const escape = (value: string | number) =>
    /[",\n]/.test(String(value)) ? `"${String(value).replace(/"/g, '""')}"` : String(value);
  const csv = [headers, ...rows].map((row) => row.map(escape).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([`\ufeff${csv}`], { type: 'text/csv;charset=utf-8' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
}

export default function AdminPage({
  users,
  config,
  days,
  year,
  month,
  feedback,
  organization,
  okr,
  onUsersChange,
  onConfigChange,
  onFeedbackChange,
  onOrganizationChange,
  onOkrChange,
}: Props) {
  const [tab, setTab] = useState<AdminTab>('config');
  const [dimensionsOpen, setDimensionsOpen] = useState(false);
  const [manageLine, setManageLine] = useState<string | null>(null);
  const [accountSearch, setAccountSearch] = useState('');
  const [rosterSearch, setRosterSearch] = useState('');
  const [apiKeyName, setApiKeyName] = useState('');
  const [apiKeys, setApiKeys] = useState<ApiKeyRow[]>([]);
  const [newSecret, setNewSecret] = useState<string | null>(null);
  const [feedbackDetail, setFeedbackDetail] = useState<FeedbackItem | null>(null);

  const activities = useMemo(() => buildActivities(config), [config]);
  const selectedMonth = `${year}-${String(month + 1).padStart(2, '0')}`;
  const monthDays = Object.values(days)
    .filter((day) => day.date.startsWith(selectedMonth))
    .sort((a, b) => a.date.localeCompare(b.date));
  const filteredUsers = users.filter((user) =>
    `${user.name} ${user.employeeId} ${user.department}`
      .toLowerCase()
      .includes(accountSearch.trim().toLowerCase()),
  );
  const filteredRoster = users.filter((user) =>
    `${user.name} ${user.employeeId} ${user.department}`
      .toLowerCase()
      .includes(rosterSearch.trim().toLowerCase()),
  );

  const roleLabel = (role: UserRole) => (role === 'super_admin' ? '管理员' : '填报用户');

  const updateRole = (userId: string, role: UserRole) => {
    onUsersChange(users.map((user) => (user.id === userId ? { ...user, role } : user)));
  };

  const toggleActive = (userId: string) => {
    onUsersChange(users.map((user) => (user.id === userId ? { ...user, active: !user.active } : user)));
  };

  const exportTimesheets = () => {
    const headers = [
      '姓名',
      '工号',
      '部门',
      '日期',
      '工作地点',
      '工作项',
      '投入目的',
      'KR关联',
      'KI编号',
      'KI内容',
      'O关联',
      'KR Owner',
      'KR Partner',
      '工时',
      '需求',
      '备注',
    ];
    const rows = monthDays.flatMap((day) =>
      day.lines
        .filter((line) => line.code || line.hours)
        .map((line) => {
          const objectiveCodes = line.objectiveCodes.split(';').filter(Boolean);
          const objectiveTitles = line.objectiveTitles.split(';').filter(Boolean);
          return [
            users[0]?.name ?? '',
            users[0]?.employeeId ?? '',
            users[0]?.department ?? '',
            day.date,
            config.locations.find((location) => location.value === day.location)?.labelZh ??
              day.location,
            line.code,
            line.code.split('-').slice(-1)[0] ?? '',
            line.krId === NO_KR_ID
              ? '无关联KR'
              : line.krId
                ? `${line.krTitle}(${line.krCode})`
                : '',
            line.kiCode,
            line.kiTitle,
            objectiveCodes
              .map((code, index) => `${code} ${objectiveTitles[index] ?? ''}`.trim())
              .join('；'),
            line.owner,
            line.partner,
            line.hours,
            line.requirementTitle,
            line.remark,
          ];
        }),
    );
    csvDownload(`Mindigital_工时导出_${selectedMonth}.csv`, headers, rows);
  };

  const createApiKey = () => {
    const name = apiKeyName.trim();
    if (!name) return;
    const body = Array.from(crypto.getRandomValues(new Uint8Array(20)))
      .map((value) => value.toString(16).padStart(2, '0'))
      .join('');
    const secret = `tsk_live_${body}`;
    setApiKeys((current) => [
      {
        id: crypto.randomUUID(),
        name,
        prefix: secret.slice(0, 16),
        creator: users[0]?.name ?? '管理员',
        createdAt: new Date().toLocaleString('zh-CN', { hour12: false }),
        lastUsed: '—',
        calls: 0,
      },
      ...current,
    ]);
    setNewSecret(secret);
    setApiKeyName('');
  };

  return (
    <div className="admin-page">
      <header className="admin-head">
        <div>
          <span className="editor-kicker">后台配置</span>
          <h1>{TAB_LABELS.find(([key]) => key === tab)?.[1]}</h1>
        </div>
      </header>

      <nav className="admin-tabs" role="tablist" aria-label="后台配置">
        {TAB_LABELS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            className={tab === key ? 'is-active' : undefined}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </nav>

      {tab === 'config' ? (
        <>
          <div className="admin-grid">
            <section className="card dim-settings">
              <div className="dim-head">
                <div>
                  <h2>业务线 · 产品 · 投入目的</h2>
                  <p className="dim-sub">
                    {config.businessLines.length} 业务线 · {config.products.length} 产品 ·{' '}
                    {config.stages.length} 投入目的
                  </p>
                  <p className="dim-sub">
                    {activities.length} 启用 · {config.businessLines.length * config.products.length * config.stages.length - activities.length} 停用
                  </p>
                </div>
                <div className="dim-actions">
                  <button type="button" className="btn btn-brand" onClick={() => setTab('config')}>
                    保存配置
                  </button>
                  <button type="button" className="btn btn-ghost" onClick={() => setDimensionsOpen(true)}>
                    编辑维度
                  </button>
                </div>
              </div>

              <div className="dim-grid">
                {config.businessLines.map((line) => {
                  const lineActivities = activities.filter((activity) => activity.category === line);
                  const products = config.products.filter((product) =>
                    lineActivities.some((activity) => activity.product === product),
                  );
                  return (
                    <article className="dim-card" key={line}>
                      <div className="dim-card-head">
                        <div>
                          <h3>{line}</h3>
                          <p>{lineActivities.length} 启用 · 0 停用</p>
                        </div>
                        <button type="button" className="link-btn" onClick={() => setManageLine(line)}>
                          管理组合
                        </button>
                      </div>
                      <div className="dim-rows">
                        {products.map((product) => (
                          <div className="dim-row" key={product}>
                            <span>{product}</span>
                            <span className="dim-count">
                              {config.stages.filter((stage) =>
                                lineActivities.some(
                                  (activity) => activity.product === product && activity.stage === stage,
                                ),
                              ).join('、')}
                            </span>
                          </div>
                        ))}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            <section className="card alert-settings">
              <div className="alert-head">
                <div>
                  <h2>通知规则</h2>
                  <p className="alert-sub">统一提醒规则、通知渠道与每日发送时间。</p>
                </div>
                <button type="button" className="btn btn-brand">
                  保存配置
                </button>
              </div>
              <div className="alert-channel-row">
                <label className="alert-channel-toggle">
                  <span className="alert-switch">
                    <input
                      type="checkbox"
                      checked={config.alerts.emailEnabled}
                      onChange={(event) =>
                        onConfigChange({
                          ...config,
                          alerts: { ...config.alerts, emailEnabled: event.target.checked },
                        })
                      }
                    />
                    <span className="alert-switch-ui" />
                  </span>
                  <strong>邮件通知</strong>
                </label>
                <label className="alert-channel-toggle">
                  <span className="alert-switch">
                    <input
                      type="checkbox"
                      checked={config.alerts.wecomEnabled}
                      onChange={(event) =>
                        onConfigChange({
                          ...config,
                          alerts: { ...config.alerts, wecomEnabled: event.target.checked },
                        })
                      }
                    />
                    <span className="alert-switch-ui" />
                  </span>
                  <strong>企业微信通知</strong>
                </label>
                <span className="alert-channel-meta">发送对象：在库填报用户</span>
                <span className="alert-channel-meta">每天 18:00 检查</span>
              </div>
              <div className="alert-rules">
                {config.alerts.rules.slice(0, 2).map((rule) => (
                  <div className="alert-rule" key={rule.type}>
                    <label className="alert-rule-main">
                      <span className="alert-switch">
                        <input
                          type="checkbox"
                          checked={rule.enabled}
                          onChange={(event) =>
                            onConfigChange({
                              ...config,
                              alerts: {
                                ...config.alerts,
                                rules: config.alerts.rules.map((item) =>
                                  item.type === rule.type
                                    ? { ...item, enabled: event.target.checked }
                                    : item,
                                ),
                              },
                            })
                          }
                        />
                        <span className="alert-switch-ui" />
                      </span>
                      <strong>
                        {rule.type === 'missing_days' ? '连续未填工时' : '上一个工作日未填工时'}
                      </strong>
                    </label>
                    {rule.type === 'missing_days' ? (
                      <label className="alert-threshold">
                        <input
                          type="number"
                          value={rule.threshold}
                          onChange={(event) =>
                            onConfigChange({
                              ...config,
                              alerts: {
                                ...config.alerts,
                                rules: config.alerts.rules.map((item) =>
                                  item.type === rule.type
                                    ? { ...item, threshold: Number(event.target.value) }
                                    : item,
                                ),
                              },
                            })
                          }
                        />
                        <span>个工作日</span>
                      </label>
                    ) : null}
                  </div>
                ))}
              </div>
            </section>
          </div>

          <section className="card roster-settings">
            <div className="roster-head">
              <div>
                <h2>Timesheet在库账号</h2>
                <p className="roster-sub">共 {users.length} 个账号</p>
              </div>
              <label className="roster-search">
                <Icon.Search size={14} />
                <input
                  value={accountSearch}
                  placeholder="搜索姓名 / 邮箱 / 部门"
                  onChange={(event) => setAccountSearch(event.target.value)}
                />
              </label>
            </div>
            <div className="roster-table-wrap">
              <table className="roster-table">
                <thead>
                  <tr>
                    <th>姓名（中 / 英）</th>
                    <th>邮箱</th>
                    <th>部门</th>
                    <th>角色</th>
                    <th>状态</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user) => (
                    <tr key={user.id}>
                      <td>
                        <strong>{user.name}</strong>
                        <br />
                        <span>EN · {user.name}</span>
                      </td>
                      <td>{user.employeeId.toLowerCase()}@mindigitalgroup.com</td>
                      <td>{user.department}</td>
                      <td>
                        <select
                          className="input"
                          value={user.role}
                          onChange={(event) => updateRole(user.id, event.target.value as UserRole)}
                        >
                          <option value="super_admin">管理员</option>
                          <option value="employee">填报用户</option>
                        </select>
                      </td>
                      <td>
                        <button type="button" className="link-btn" onClick={() => toggleActive(user.id)}>
                          {user.active ? '启用' : '停用'}
                        </button>
                      </td>
                      <td>{roleLabel(user.role)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pagination">
              <span>第 1-{filteredUsers.length} 条，共 {filteredUsers.length} 条</span>
              <button type="button" className="btn btn-ghost">
                上一页
              </button>
              <span>第 1 / 1 页</span>
              <button type="button" className="btn btn-ghost">
                下一页
              </button>
            </div>
          </section>
        </>
      ) : null}

      {tab === 'okr' ? (
        <OkrPanel okr={okr} defaultMonth={selectedMonth} onChange={onOkrChange} />
      ) : null}

      {tab === 'organization' ? (
        <OrganizationPanel
          organization={organization}
          onChange={onOrganizationChange}
        />
      ) : null}

      {tab === 'roster' ? (
        <section className="card roster-settings">
          <div className="roster-head">
            <div>
              <h2>部门员工花名册</h2>
              <p className="roster-sub">共 {users.length} 人</p>
            </div>
            <div className="roster-tools">
              <label className="roster-search">
                <Icon.Search size={14} />
                <input
                  value={rosterSearch}
                  placeholder="搜索姓名 / 部门 / 工号"
                  onChange={(event) => setRosterSearch(event.target.value)}
                />
              </label>
              <button type="button" className="btn btn-brand">
                导出 Excel
              </button>
            </div>
          </div>
          <div className="roster-table-wrap">
            <table className="roster-table">
              <thead>
                <tr>
                  <th>工号 / 企业微信 Userid</th>
                  <th>姓名</th>
                  <th>部门</th>
                  <th>在职状态</th>
                  <th>状态变更日期</th>
                  <th>职级</th>
                  <th>岗位（内部）</th>
                  <th>岗位（外部）</th>
                  <th>生效时间</th>
                </tr>
              </thead>
              <tbody>
                {filteredRoster.map((user, index) => (
                  <tr key={user.id}>
                    <td>{user.employeeId}</td>
                    <td>{user.name}</td>
                    <td>{user.department}</td>
                    <td>{user.active ? '在职' : '不在名单'}</td>
                    <td>{index === 0 ? '2026-11-30 09:12' : '—'}</td>
                    <td>{index === 0 ? 'P5' : '—'}</td>
                    <td>{index === 0 ? '交付运营' : '—'}</td>
                    <td>{index === 0 ? 'Delivery Operations' : '—'}</td>
                    <td>{index === 0 ? '2026-11-30 09:12' : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {tab === 'export' ? (
        <section className="card export-settings">
          <header className="export-head">
            <h2>数据导出</h2>
            <div className="export-controls">
              <label className="export-month">
                归属月
                <select value={selectedMonth} onChange={() => undefined}>
                  <option>{selectedMonth}</option>
                </select>
              </label>
              <button type="button" className="btn btn-brand" onClick={exportTimesheets}>
                导出 Excel
              </button>
            </div>
          </header>

          <section className="export-section">
            <h3>月度工时调整</h3>
            <div className="adjust-query">
              <label className="export-field">
                <span>* 姓名</span>
                <input className="input" placeholder="搜索姓名" />
              </label>
              <label className="export-field">
                <span>* 年月</span>
                <select className="input" value={selectedMonth} onChange={() => undefined}>
                  <option>{selectedMonth}</option>
                </select>
              </label>
            </div>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>日期</th>
                    <th>工作地点</th>
                    <th>工作项</th>
                    <th>KR</th>
                    <th>原始工时</th>
                    <th>调整后工时</th>
                    <th>原因</th>
                  </tr>
                </thead>
                <tbody>
                  {monthDays.slice(0, 8).flatMap((day) =>
                    day.lines
                      .filter((line) => line.hours > 0)
                      .map((line) => (
                        <tr key={`${day.date}-${line.id}`}>
                          <td>{day.date}</td>
                          <td>
                            {config.locations.find((location) => location.value === day.location)?.labelZh ??
                              '—'}
                          </td>
                          <td>{line.code}</td>
                          <td>
                            {line.krId === NO_KR_ID
                              ? '无关联KR'
                              : line.krId
                                ? `${line.krTitle}(${line.krCode})`
                                : '—'}
                          </td>
                          <td>{line.hours.toFixed(1)}</td>
                          <td>
                            <input className="input" defaultValue={line.hours.toFixed(1)} />
                          </td>
                          <td>
                            <input className="input" placeholder="选填" />
                          </td>
                        </tr>
                      )),
                  )}
                </tbody>
              </table>
            </div>
            <div className="export-adjust-actions">
              <button type="button" className="btn btn-brand">
                保存调整
              </button>
            </div>
          </section>
        </section>
      ) : null}

      {tab === 'feedback' ? (
        <section className="card feedback-panel">
          <header className="feedback-head">
            <div>
              <h2>匿名反馈</h2>
              <p className="feedback-sub">{feedback.length} 条 · 按提交时间倒序，最多展示最近 100 条</p>
            </div>
            <div className="feedback-actions">
              <button type="button" className="btn btn-ghost">
                刷新
              </button>
              <button
                type="button"
                className="btn btn-brand"
                disabled={feedback.length === 0}
                onClick={() =>
                  csvDownload(
                    'Mindigital_匿名反馈.csv',
                    ['反馈编号', '反馈内容', '提交时间'],
                    feedback.map((item, index) => [`FB-${index + 1}`, item.content, item.createdAt]),
                  )
                }
              >
                导出 Excel
              </button>
            </div>
          </header>
          <div className="feedback-layout">
            <section className="feedback-block">
              <header className="feedback-block-head">
                <h3>反馈列表</h3>
                <span className="feedback-count">{feedback.length} 条</span>
              </header>
              {feedback.length === 0 ? (
                <p className="feedback-empty">还没有收到匿名反馈。员工在填报页提交后，会实时出现在这里。</p>
              ) : (
                <div className="feedback-table-wrap">
                  <table className="admin-table">
                    <tbody>
                      {feedback.map((item) => (
                        <tr
                          className="feedback-row"
                          key={item.id}
                          onClick={() => setFeedbackDetail(item)}
                        >
                          <td>{item.content}</td>
                          <td className="feedback-time">
                            {new Date(item.createdAt).toLocaleString('zh-CN', { hour12: false })}
                          </td>
                          <td>
                            <button
                              type="button"
                              className="link-btn is-danger"
                              onClick={(event) => {
                                event.stopPropagation();
                                onFeedbackChange(feedback.filter((entry) => entry.id !== item.id));
                              }}
                            >
                              删除
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
            <section className="feedback-block feedback-cloud-block">
              <header className="feedback-block-head">
                <h3>高频词</h3>
                <span className="feedback-count">Top 20</span>
              </header>
              <FeedbackWordCloud />
            </section>
          </div>
        </section>
      ) : null}

      {tab === 'api_keys' ? (
        <section className="card api-keys-panel">
          <header className="api-keys-head">
            <div className="api-keys-heading">
              <span className="api-keys-icon">
                <Icon.Lock size={18} />
              </span>
              <div>
                <h2>密钥列表</h2>
                <p>共 {apiKeys.length} 个密钥</p>
              </div>
            </div>
          </header>
          <div className="api-key-create">
            <label className="api-key-field">
              <span>密钥名称</span>
              <input
                className="input api-key-name"
                value={apiKeyName}
                placeholder="例如：BI 只读"
                maxLength={40}
                onChange={(event) => setApiKeyName(event.target.value)}
              />
            </label>
            <button type="button" className="btn btn-brand" disabled={!apiKeyName.trim()} onClick={createApiKey}>
              生成密钥
            </button>
          </div>
          <div className="api-keys-table-wrap">
            <table className="api-keys-table">
              <thead>
                <tr>
                  <th>名称</th>
                  <th>前缀</th>
                  <th>创建人</th>
                  <th>创建时间</th>
                  <th>最近调用</th>
                  <th>调用次数</th>
                  <th>失效时间</th>
                  <th>状态</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {apiKeys.map((key) => (
                  <tr key={key.id}>
                    <td className="api-key-name-cell">
                      <strong>{key.name}</strong>
                    </td>
                    <td>
                      <code className="api-key-prefix">{key.prefix}…</code>
                    </td>
                    <td>{key.creator}</td>
                    <td>{key.createdAt}</td>
                    <td>{key.lastUsed}</td>
                    <td>{key.calls}</td>
                    <td>
                      <span className="api-key-expiry">
                        {new Date(Date.now() + 90 * 86400_000).toLocaleDateString('zh-CN')}
                      </span>
                    </td>
                    <td>
                      <span className="api-key-status is-active">生效</span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={() => setApiKeys(apiKeys.filter((item) => item.id !== key.id))}
                      >
                        删除
                      </button>
                    </td>
                  </tr>
                ))}
                {apiKeys.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="api-keys-empty">
                      还没有密钥
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
          <section className="api-spec-card">
            <span className="api-spec-icon">
              <Icon.FileText size={18} />
            </span>
            <div className="api-spec-copy-block">
              <h2>接口规范</h2>
              <p>复制 Markdown 后提供给调用方使用</p>
            </div>
            <button
              type="button"
              className="btn api-spec-copy"
              onClick={() =>
                navigator.clipboard?.writeText(
                  'Authorization: Bearer tsk_live_...\nBase URL: /api/open/v1\n只读、全局、永久有效',
                )
              }
            >
              复制接口规范
            </button>
          </section>
        </section>
      ) : null}

      {dimensionsOpen ? (
        <Modal
          title="编辑业务维度"
          subtitle="业务线、产品和投入目的默认生成完整组合。"
          width={760}
          onClose={() => setDimensionsOpen(false)}
          footer={
            <button type="button" className="btn btn-brand" onClick={() => setDimensionsOpen(false)}>
              保存维度
            </button>
          }
        >
          <div className="dim-grid">
            {(['businessLines', 'products', 'stages'] as const).map((field) => (
              <section className="dim-card" key={field}>
                <h3>{field === 'businessLines' ? '业务线' : field === 'products' ? '产品' : '投入目的'}</h3>
                <div className="dim-rows">
                  {config[field].map((value, index) => (
                    <div className="dim-row" key={value}>
                      <input
                        className="input dim-input"
                        value={value}
                        onChange={(event) => {
                          const values = [...config[field]];
                          values[index] = event.target.value;
                          onConfigChange({ ...config, [field]: values });
                        }}
                      />
                      <button
                        type="button"
                        className="btn btn-ghost dim-remove"
                        disabled={config[field].length <= 1}
                        onClick={() =>
                          onConfigChange({
                            ...config,
                            [field]: config[field].filter((item) => item !== value),
                          })
                        }
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  className="btn btn-ghost dim-add"
                  onClick={() =>
                    onConfigChange({
                      ...config,
                      [field]: [
                        ...config[field],
                        field === 'stages' ? `目的${config[field].length + 1}` : `新${config[field].length + 1}`,
                      ],
                    })
                  }
                >
                  + 添加
                </button>
              </section>
            ))}
          </div>
        </Modal>
      ) : null}

      {manageLine ? (
        <Modal
          title={`${manageLine} · 有效组合`}
          subtitle="停用后不会删除维度值，历史工时保持不变。"
          width={700}
          onClose={() => setManageLine(null)}
          footer={
            <button type="button" className="btn btn-brand" onClick={() => setManageLine(null)}>
              完成
            </button>
          }
        >
          <div className="combo-list">
            {config.products.flatMap((product) =>
              config.stages.map((stage) => {
                const code = `${manageLine}-${product}-${stage}`;
                const enabled = !config.excludedCodes.includes(code);
                return (
                  <div className="combo-row" key={code}>
                    <span>{code}</span>
                    <button
                      type="button"
                      className={`btn ${enabled ? 'btn-ghost' : 'btn-brand'}`}
                      onClick={() =>
                        onConfigChange({
                          ...config,
                          excludedCodes: enabled
                            ? [...config.excludedCodes, code]
                            : config.excludedCodes.filter((item) => item !== code),
                        })
                      }
                    >
                      {enabled ? '停用' : '启用'}
                    </button>
                  </div>
                );
              }),
            )}
          </div>
        </Modal>
      ) : null}

      {newSecret ? (
        <Modal
          title="密钥已生成"
          subtitle="完整密钥只显示这一次。"
          width={620}
          onClose={() => setNewSecret(null)}
          footer={
            <button type="button" className="btn btn-brand" onClick={() => setNewSecret(null)}>
              我已保存
            </button>
          }
        >
          <p className="api-key-once-hint">请立即复制并妥善保存，关闭后无法再次查看完整密钥。</p>
          <div className="api-key-plain">
            <code>{newSecret}</code>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => navigator.clipboard?.writeText(newSecret)}
            >
              复制
            </button>
          </div>
        </Modal>
      ) : null}

      {feedbackDetail ? (
        <Modal
          title="反馈详情"
          width={560}
          onClose={() => setFeedbackDetail(null)}
          footer={
            <button type="button" className="btn btn-brand" onClick={() => setFeedbackDetail(null)}>
              关闭
            </button>
          }
        >
          <p className="feedback-detail-content">{feedbackDetail.content}</p>
          <dl className="feedback-detail-meta">
            <dt>提交时间</dt>
            <dd>{new Date(feedbackDetail.createdAt).toLocaleString('zh-CN', { hour12: false })}</dd>
            <dt>反馈编号</dt>
            <dd>{feedbackDetail.id}</dd>
          </dl>
        </Modal>
      ) : null}
    </div>
  );
}
