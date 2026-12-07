import { toKey } from './date';

export interface WecomDepartment {
  id: string;
  name: string;
  parentId: string | null;
  leaderIds: string[];
}

export interface WecomUser {
  id: string;
  name: string;
  employeeNo: string;
  departmentId: string;
  position: string;
  active: boolean;
}

export type ReviewScopeKind = 'wecom_department' | 'custom_members';

export interface ReviewScope {
  id: string;
  name: string;
  kind: ReviewScopeKind;
  departmentId: string | null;
}

export interface ScopeMembership {
  id: string;
  scopeId: string;
  userId: string;
  effectiveFrom: string;
  effectiveTo: string | null;
}

export interface LeaderAssignment {
  id: string;
  scopeId: string;
  userId: string;
  effectiveFrom: string;
  effectiveTo: string | null;
}

export interface OrganizationState {
  departments: WecomDepartment[];
  users: WecomUser[];
  reviewScopes: ReviewScope[];
  memberships: ScopeMembership[];
  leaderAssignments: LeaderAssignment[];
}

export const INITIAL_ORGANIZATION: OrganizationState = {
  departments: [
    { id: 'mock-root', name: '演示交付中心', parentId: null, leaderIds: ['mock-director'] },
    { id: 'mock-team-a', name: '演示交付一组', parentId: 'mock-root', leaderIds: ['mock-lead'] },
    { id: 'mock-team-b', name: '演示交付二组', parentId: 'mock-root', leaderIds: ['mock-lead-b'] },
  ],
  users: [
    {
      id: 'user-1',
      name: '演示管理员',
      employeeNo: 'demo-admin',
      departmentId: 'mock-team-a',
      position: '演示组长',
      active: true,
    },
    {
      id: 'user-3',
      name: '员工 A',
      employeeNo: 'demo-a',
      departmentId: 'mock-team-a',
      position: '演示成员',
      active: true,
    },
    {
      id: 'user-4',
      name: '员工 B',
      employeeNo: 'demo-b',
      departmentId: 'mock-team-a',
      position: '演示成员',
      active: true,
    },
    {
      id: 'user-5',
      name: '员工 C',
      employeeNo: 'demo-c',
      departmentId: 'mock-team-a',
      position: '演示成员',
      active: true,
    },
    {
      id: 'user-6',
      name: '员工 D',
      employeeNo: 'demo-d',
      departmentId: 'mock-team-a',
      position: '演示成员',
      active: true,
    },
    {
      id: 'user-7',
      name: '员工 E',
      employeeNo: 'demo-e',
      departmentId: 'mock-team-a',
      position: '演示新成员',
      active: true,
    },
    {
      id: 'mock-lead',
      name: 'Mock 一组负责人',
      employeeNo: 'demo-lead',
      departmentId: 'mock-team-a',
      position: '演示部门负责人',
      active: true,
    },
    {
      id: 'user-8',
      name: '员工 F',
      employeeNo: 'demo-f',
      departmentId: 'mock-team-b',
      position: '演示成员',
      active: true,
    },
    {
      id: 'user-9',
      name: '员工 G',
      employeeNo: 'demo-g',
      departmentId: 'mock-team-b',
      position: '演示成员',
      active: true,
    },
    {
      id: 'user-10',
      name: '员工 H',
      employeeNo: 'demo-h',
      departmentId: 'mock-team-b',
      position: '演示成员',
      active: true,
    },
    {
      id: 'mock-lead-b',
      name: 'Mock 二组负责人',
      employeeNo: 'demo-lead-b',
      departmentId: 'mock-team-b',
      position: '演示部门负责人',
      active: true,
    },
    {
      id: 'mock-director',
      name: 'Mock 中心负责人',
      employeeNo: 'demo-director',
      departmentId: 'mock-root',
      position: '演示中心负责人',
      active: true,
    },
  ],
  reviewScopes: [
    {
      id: 'scope-team-a',
      name: '演示交付一组',
      kind: 'wecom_department',
      departmentId: 'mock-team-a',
    },
    {
      id: 'scope-team-b',
      name: '演示交付二组',
      kind: 'wecom_department',
      departmentId: 'mock-team-b',
    },
  ],
  memberships: [
    {
      id: 'member-a-team-a',
      scopeId: 'scope-team-a',
      userId: 'user-3',
      effectiveFrom: '2026-01-01',
      effectiveTo: null,
    },
    {
      id: 'member-b-team-a',
      scopeId: 'scope-team-a',
      userId: 'user-4',
      effectiveFrom: '2026-01-01',
      effectiveTo: null,
    },
    {
      id: 'member-d-team-a',
      scopeId: 'scope-team-a',
      userId: 'user-6',
      effectiveFrom: '2026-01-01',
      effectiveTo: null,
    },
    {
      id: 'member-history',
      scopeId: 'scope-team-a',
      userId: 'user-5',
      effectiveFrom: '2026-01-01',
      effectiveTo: '2026-12-06',
    },
    {
      id: 'member-new',
      scopeId: 'scope-team-a',
      userId: 'user-7',
      effectiveFrom: '2026-12-07',
      effectiveTo: null,
    },
    {
      id: 'member-f-team-b',
      scopeId: 'scope-team-b',
      userId: 'user-8',
      effectiveFrom: '2026-01-01',
      effectiveTo: null,
    },
    {
      id: 'member-g-team-b',
      scopeId: 'scope-team-b',
      userId: 'user-9',
      effectiveFrom: '2026-01-01',
      effectiveTo: null,
    },
    {
      id: 'member-h-team-b',
      scopeId: 'scope-team-b',
      userId: 'user-10',
      effectiveFrom: '2026-01-01',
      effectiveTo: null,
    },
  ],
  leaderAssignments: [
    {
      id: 'leader-demo-team-a',
      scopeId: 'scope-team-a',
      userId: 'user-1',
      effectiveFrom: '2026-09-01',
      effectiveTo: null,
    },
    {
      id: 'leader-future',
      scopeId: 'scope-team-a',
      userId: 'mock-lead',
      effectiveFrom: '2027-01-01',
      effectiveTo: null,
    },
    {
      id: 'leader-demo-team-b',
      scopeId: 'scope-team-b',
      userId: 'mock-lead-b',
      effectiveFrom: '2026-09-01',
      effectiveTo: null,
    },
  ],
};

export function isEffective(
  from: string,
  to: string | null,
  date: string,
): boolean {
  return from <= date && (to === null || date <= to);
}

export function departmentSubtreeIds(
  departments: WecomDepartment[],
  departmentId: string,
): string[] {
  const ids = new Set([departmentId]);
  let changed = true;
  while (changed) {
    changed = false;
    departments.forEach((department) => {
      if (department.parentId && ids.has(department.parentId) && !ids.has(department.id)) {
        ids.add(department.id);
        changed = true;
      }
    });
  }
  return [...ids];
}

export function usersInDepartment(
  organization: OrganizationState,
  departmentId: string,
): WecomUser[] {
  const ids = new Set(departmentSubtreeIds(organization.departments, departmentId));
  return organization.users.filter((user) => user.active && ids.has(user.departmentId));
}

export function membersAt(
  organization: OrganizationState,
  scopeId: string,
  date: string,
): WecomUser[] {
  const userIds = new Set(
    organization.memberships
      .filter(
        (membership) =>
          membership.scopeId === scopeId &&
          isEffective(membership.effectiveFrom, membership.effectiveTo, date),
      )
      .map((membership) => membership.userId),
  );
  return organization.users.filter(
    (user) => user.active && userIds.has(user.id),
  );
}

export function leaderScopesAt(
  organization: OrganizationState,
  userId: string,
  date: string,
): ReviewScope[] {
  const scopeIds = new Set(
    organization.leaderAssignments
      .filter(
        (assignment) =>
          assignment.userId === userId &&
          isEffective(assignment.effectiveFrom, assignment.effectiveTo, date),
      )
      .map((assignment) => assignment.scopeId),
  );
  return organization.reviewScopes.filter((scope) => scopeIds.has(scope.id));
}

export function isLeaderAt(
  organization: OrganizationState,
  userId: string,
  date: string,
): boolean {
  return leaderScopesAt(organization, userId, date).length > 0;
}

export function assignmentLabel(
  assignment: LeaderAssignment,
  today: string,
  users: WecomUser[],
  scopes: ReviewScope[],
): {
  state: 'active' | 'scheduled' | 'ended';
  userName: string;
  scopeName: string;
} {
  const state =
    assignment.effectiveFrom > today
      ? 'scheduled'
      : assignment.effectiveTo && assignment.effectiveTo < today
        ? 'ended'
        : 'active';
  return {
    state,
    userName: users.find((user) => user.id === assignment.userId)?.name ?? assignment.userId,
    scopeName: scopes.find((scope) => scope.id === assignment.scopeId)?.name ?? assignment.scopeId,
  };
}

export function currentDateKey(): string {
  return toKey(new Date());
}
