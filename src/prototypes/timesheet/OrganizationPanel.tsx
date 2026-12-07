import { useMemo, useState } from 'react';
import { addDays, fromKey, toKey } from './lib/date';
import {
  assignmentLabel,
  currentDateKey,
  isEffective,
  membersAt,
  usersInDepartment,
  type LeaderAssignment,
  type OrganizationState,
  type ReviewScopeKind,
  type ScopeMembership,
} from './lib/organization';
import { Icon } from './ui';

interface Props {
  organization: OrganizationState;
  onChange: (organization: OrganizationState) => void;
}

interface TreeRow {
  id: string;
  name: string;
  depth: number;
  leaderNames: string[];
}

function organizationTree(organization: OrganizationState): TreeRow[] {
  const rows: TreeRow[] = [];
  const byParent = new Map<string | null, OrganizationState['departments']>();
  organization.departments.forEach((department) => {
    const siblings = byParent.get(department.parentId) ?? [];
    siblings.push(department);
    byParent.set(department.parentId, siblings);
  });
  const walk = (parentId: string | null, depth: number) => {
    (byParent.get(parentId) ?? []).forEach((department) => {
      rows.push({
        id: department.id,
        name: department.name,
        depth,
        leaderNames: department.leaderIds
          .map((id) => organization.users.find((user) => user.id === id)?.name ?? id)
          .filter(Boolean),
      });
      walk(department.id, depth + 1);
    });
  };
  walk(null, 0);
  return rows;
}

export default function OrganizationPanel({ organization, onChange }: Props) {
  const today = currentDateKey();
  const yesterday = toKey(addDays(fromKey(today), -1));
  const tree = useMemo(() => organizationTree(organization), [organization]);
  const [createOpen, setCreateOpen] = useState(false);
  const [scopeName, setScopeName] = useState('');
  const [scopeKind, setScopeKind] = useState<ReviewScopeKind>('custom_members');
  const [scopeDepartmentId, setScopeDepartmentId] = useState(
    organization.departments[0]?.id ?? '',
  );
  const [memberScopeId, setMemberScopeId] = useState<string | null>(null);
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [leaderScopeId, setLeaderScopeId] = useState(organization.reviewScopes[0]?.id ?? '');
  const [leaderUserId, setLeaderUserId] = useState('user-1');
  const [leaderFrom, setLeaderFrom] = useState(today);
  const [leaderTo, setLeaderTo] = useState('');
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const memberScope = organization.reviewScopes.find((scope) => scope.id === memberScopeId);
  const activeUsers = organization.users.filter((user) => user.active);

  const setFeedback = (ok: boolean, text: string) => {
    setMessage({ ok, text });
  };

  const createScope = () => {
    const name = scopeName.trim();
    if (!name) {
      setFeedback(false, '请输入 Review 范围名称。');
      return;
    }
    if (organization.reviewScopes.some((scope) => scope.name === name)) {
      setFeedback(false, 'Review 范围名称已存在。');
      return;
    }
    const id = `scope-${Date.now().toString(36)}`;
    const departmentId =
      scopeKind === 'wecom_department' ? scopeDepartmentId : null;
    const initialMembers =
      scopeKind === 'wecom_department' && departmentId
        ? usersInDepartment(organization, departmentId)
        : [];
    onChange({
      ...organization,
      reviewScopes: [
        ...organization.reviewScopes,
        { id, name, kind: scopeKind, departmentId },
      ],
      memberships: [
        ...organization.memberships,
        ...initialMembers.map<ScopeMembership>((user, index) => ({
          id: `membership-${Date.now().toString(36)}-${index}`,
          scopeId: id,
          userId: user.id,
          effectiveFrom: today,
          effectiveTo: null,
        })),
      ],
    });
    setScopeName('');
    setCreateOpen(false);
    setFeedback(true, 'Review 范围已创建。');
  };

  const beginMemberEdit = (scopeId: string) => {
    setMemberScopeId(scopeId);
    setSelectedMemberIds(membersAt(organization, scopeId, today).map((user) => user.id));
    setMessage(null);
  };

  const saveMembers = () => {
    if (!memberScope) return;
    const selected = new Set(selectedMemberIds);
    const currentMemberships = organization.memberships.filter(
      (membership) =>
        membership.scopeId === memberScope.id &&
        isEffective(membership.effectiveFrom, membership.effectiveTo, today),
    );
    const currentIds = new Set(currentMemberships.map((membership) => membership.userId));
    const memberships = organization.memberships.map((membership) => {
      if (
        membership.scopeId === memberScope.id &&
        isEffective(membership.effectiveFrom, membership.effectiveTo, today) &&
        !selected.has(membership.userId)
      ) {
        return { ...membership, effectiveTo: yesterday };
      }
      return membership;
    });
    selected.forEach((userId, index) => {
      if (!currentIds.has(userId)) {
        memberships.push({
          id: `membership-${Date.now().toString(36)}-${index}`,
          scopeId: memberScope.id,
          userId,
          effectiveFrom: today,
          effectiveTo: null,
        });
      }
    });
    onChange({ ...organization, memberships });
    setMemberScopeId(null);
    setSelectedMemberIds([]);
    setFeedback(true, '成员变更从今天生效，历史周继续使用原成员关系。');
  };

  const addLeaderAssignment = () => {
    if (!leaderScopeId || !leaderUserId || !leaderFrom) {
      setFeedback(false, '请选择范围、负责人和生效日期。');
      return;
    }
    if (leaderTo && leaderTo < leaderFrom) {
      setFeedback(false, '结束日期不能早于开始日期。');
      return;
    }
    const duplicate = organization.leaderAssignments.some(
      (assignment) =>
        assignment.scopeId === leaderScopeId &&
        assignment.userId === leaderUserId &&
        assignment.effectiveFrom === leaderFrom &&
        assignment.effectiveTo === (leaderTo || null),
    );
    if (duplicate) {
      setFeedback(false, '这条负责人生效记录已存在。');
      return;
    }
    const assignment: LeaderAssignment = {
      id: `leader-${Date.now().toString(36)}`,
      scopeId: leaderScopeId,
      userId: leaderUserId,
      effectiveFrom: leaderFrom,
      effectiveTo: leaderTo || null,
    };
    onChange({
      ...organization,
      leaderAssignments: [...organization.leaderAssignments, assignment],
    });
    setLeaderTo('');
    setFeedback(true, '负责人生效记录已添加。');
  };

  return (
    <div className="org-settings">
      <section className="card org-sync-card">
        <header className="org-section-head">
          <div>
            <h2>Mock 组织架构</h2>
            <p>使用匿名模拟数据演示企业微信同步结果；原型不会连接企业微信。</p>
          </div>
          <span className="org-sync-badge">本地 Mock</span>
        </header>
        <div className="org-tree-list">
          {tree.map((row) => (
            <div
              className="org-tree-row"
              key={row.id}
              style={{ paddingLeft: `${12 + row.depth * 22}px` }}
            >
              <span className="org-tree-caret">{row.depth === 0 ? '▾' : '·'}</span>
              <strong>{row.name}</strong>
              <span className="org-tree-leader">
                {row.leaderNames.length > 0
                  ? `Mock 负责人：${row.leaderNames.join('、')}`
                  : '未设置 Mock 负责人'}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="card org-scope-card">
        <header className="org-section-head">
          <div>
            <h2>平台 Review 范围</h2>
            <p>可从 Mock 部门起步，也可建立不依赖部门层级的自定义成员范围。</p>
          </div>
          <button
            type="button"
            className="btn btn-brand"
            onClick={() => {
              setCreateOpen((current) => !current);
              setMessage(null);
            }}
          >
            <Icon.Plus size={15} />
            新建范围
          </button>
        </header>

        {createOpen ? (
          <div className="org-create-form">
            <label>
              <span>范围名称</span>
              <input
                className="input"
                value={scopeName}
                placeholder="例如：演示专项组"
                onChange={(event) => setScopeName(event.target.value)}
              />
            </label>
            <label>
              <span>来源方式</span>
              <select
                className="input"
                value={scopeKind}
                onChange={(event) => setScopeKind(event.target.value as ReviewScopeKind)}
              >
                <option value="wecom_department">Mock 部门子树</option>
                <option value="custom_members">平台自定义成员</option>
              </select>
            </label>
            {scopeKind === 'wecom_department' ? (
              <label>
                <span>起始部门</span>
                <select
                  className="input"
                  value={scopeDepartmentId}
                  onChange={(event) => setScopeDepartmentId(event.target.value)}
                >
                  {tree.map((department) => (
                    <option key={department.id} value={department.id}>
                      {department.name}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            <button type="button" className="btn btn-brand" onClick={createScope}>
              创建
            </button>
          </div>
        ) : null}

        <div className="org-scope-list">
          {organization.reviewScopes.map((scope) => {
            const members = membersAt(organization, scope.id, today);
            const department = organization.departments.find(
              (item) => item.id === scope.departmentId,
            );
            return (
              <article className="org-scope-row" key={scope.id}>
                <div className="org-scope-main">
                  <span className={`org-scope-kind is-${scope.kind}`}>
                    {scope.kind === 'wecom_department' ? 'Mock 部门' : '自定义'}
                  </span>
                  <strong>{scope.name}</strong>
                  <small>
                    {scope.kind === 'wecom_department'
                      ? `从“${department?.name ?? '未知部门'}”开始，成员关系可单独调整`
                      : '不使用企业微信部门作为权限边界'}
                  </small>
                </div>
                <div className="org-member-chips">
                  {members.map((user) => (
                    <span key={user.id}>{user.name}</span>
                  ))}
                  {members.length === 0 ? <em>暂无成员</em> : null}
                </div>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => beginMemberEdit(scope.id)}
                >
                  配置成员
                </button>
              </article>
            );
          })}
        </div>

        {memberScope ? (
          <section className="org-member-editor">
            <div className="org-member-editor-head">
              <div>
                <strong>配置“{memberScope.name}”成员</strong>
                <span>保存后从 {today} 生效，不覆盖历史周。</span>
              </div>
              <div className="org-member-editor-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setMemberScopeId(null)}>
                  取消
                </button>
                <button type="button" className="btn btn-brand" onClick={saveMembers}>
                  保存成员
                </button>
              </div>
            </div>
            <div className="org-member-grid">
              {activeUsers.map((user) => {
                const department = organization.departments.find(
                  (item) => item.id === user.departmentId,
                );
                return (
                  <label className="org-member-option" key={user.id}>
                    <input
                      type="checkbox"
                      checked={selectedMemberIds.includes(user.id)}
                      onChange={(event) =>
                        setSelectedMemberIds((current) =>
                          event.target.checked
                            ? [...current, user.id]
                            : current.filter((id) => id !== user.id),
                        )
                      }
                    />
                    <span>
                      <strong>{user.name}</strong>
                      <small>{department?.name ?? '未分配部门'}</small>
                    </span>
                  </label>
                );
              })}
            </div>
          </section>
        ) : null}
      </section>

      <section className="card org-leader-card">
        <header className="org-section-head">
          <div>
            <h2>Review 负责人生效记录</h2>
            <p>组长权限由平台维护；系统按指定日期判断谁可以查看哪个范围。</p>
          </div>
        </header>

        <div className="org-assignment-form">
          <label>
            <span>Review 范围</span>
            <select
              className="input"
              value={leaderScopeId}
              onChange={(event) => setLeaderScopeId(event.target.value)}
            >
              {organization.reviewScopes.map((scope) => (
                <option key={scope.id} value={scope.id}>
                  {scope.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>负责人</span>
            <select
              className="input"
              value={leaderUserId}
              onChange={(event) => setLeaderUserId(event.target.value)}
            >
              {activeUsers.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>生效日期</span>
            <input
              className="input"
              type="date"
              value={leaderFrom}
              onChange={(event) => setLeaderFrom(event.target.value)}
            />
          </label>
          <label>
            <span>结束日期（可选）</span>
            <input
              className="input"
              type="date"
              value={leaderTo}
              onChange={(event) => setLeaderTo(event.target.value)}
            />
          </label>
          <button type="button" className="btn btn-brand" onClick={addLeaderAssignment}>
            添加负责人
          </button>
        </div>

        <div className="org-assignment-list">
          {organization.leaderAssignments.map((assignment) => {
            const label = assignmentLabel(
              assignment,
              today,
              organization.users,
              organization.reviewScopes,
            );
            return (
              <div className="org-assignment-row" key={assignment.id}>
                <span className={`org-assignment-state is-${label.state}`}>
                  {label.state === 'active'
                    ? '生效中'
                    : label.state === 'scheduled'
                      ? '未来生效'
                      : '已结束'}
                </span>
                <strong>{label.userName}</strong>
                <span>{label.scopeName}</span>
                <small>
                  {assignment.effectiveFrom} → {assignment.effectiveTo ?? '长期'}
                </small>
              </div>
            );
          })}
        </div>
      </section>

      {message ? (
        <p className={`org-message${message.ok ? ' is-ok' : ' is-error'}`} role="status">
          {message.text}
        </p>
      ) : null}
    </div>
  );
}
