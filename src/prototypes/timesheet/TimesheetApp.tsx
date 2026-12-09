import { useEffect, useMemo, useRef, useState } from 'react';
import Calendar from './Calendar';
import DayEditor from './DayEditor';
import LoginPage from './LoginPage';
import { formatMonth, useI18n } from './i18n';
import mindigitalMark from './assets/mindigital-mark.svg';
import AdminPage from './AdminPage';
import TeamPage from './TeamPage';
import { buildActivities, loadConfig, saveConfig, type AdminConfig } from './lib/config';
import { loadUsers, saveUsers, type AppUser } from './lib/users';
import { createFeedback, type FeedbackItem } from './lib/feedback';
import {
  INITIAL_ORGANIZATION,
  isLeaderAt,
  type OrganizationState,
} from './lib/organization';
import {
  createInitialOkrState,
  keyResultOptionsForMonth,
  monthOfDate,
  type OkrState,
} from './lib/okr';
import {
  addDays,
  editableFromKey,
  fromKey,
  isFutureMonthKey,
  isPastMonthKey,
  isLockedKey,
  toKey,
} from './lib/date';
import { isWorkday } from './lib/holidays';
import {
  blankDay,
  cloneDay,
  createLine,
  dayTotal,
  monthStats,
  statusOf,
  validateDay,
  type ActivityLine,
  type AppState,
  type DayRecord,
  type ValidationIssue,
} from './lib/model';
import { REQUIREMENTS } from './lib/requirements';
import { loadState, persist } from './lib/storage';
import { Icon, Modal, Toast, type ToastState, type ToastTone } from './ui';
import './production.css';
import './prototype-overrides.css';

function draftFor(state: AppState, key: string): DayRecord {
  const record = state.days[key];
  return record ? cloneDay(record) : blankDay(key, '', state.defaultTarget);
}

export default function TimesheetApp() {
  const { t, lang, setLang } = useI18n();
  const [okr, setOkr] = useState<OkrState>(() => createInitialOkrState());
  const [state, setState] = useState<AppState>(() => loadState(okr));
  const [todayKey, setTodayKey] = useState(() => toKey(new Date()));
  const [selectedKey, setSelectedKey] = useState(todayKey);
  const [draft, setDraft] = useState<DayRecord>(() => draftFor(state, todayKey));
  const [dirty, setDirty] = useState(false);
  const [issues, setIssues] = useState<ValidationIssue[]>([]);
  const [view, setView] = useState(() => {
    const today = new Date();
    return { y: today.getFullYear(), m: today.getMonth() };
  });
  const [toast, setToast] = useState<ToastState | null>(null);
  const [page, setPage] = useState<'timesheet' | 'admin' | 'team'>('timesheet');
  const [authed, setAuthed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [approvalEntered, setApprovalEntered] = useState(false);
  const [config, setConfig] = useState<AdminConfig>(() => loadConfig());
  const [users, setUsers] = useState<AppUser[]>(() => loadUsers());
  const [feedback, setFeedback] = useState<FeedbackItem[]>([]);
  const [organization, setOrganization] = useState<OrganizationState>(INITIAL_ORGANIZATION);
  const [pendingCopy, setPendingCopy] = useState<DayRecord | null>(null);
  const toastTimer = useRef<number | null>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const currentUser = users[0];
  const isAdmin = currentUser?.role === 'super_admin';
  const canReviewTeam = currentUser
    ? isLeaderAt(organization, currentUser.id, todayKey)
    : false;
  const activities = useMemo(() => buildActivities(config), [config]);
  const krOptions = useMemo(
    () => keyResultOptionsForMonth(okr, monthOfDate(selectedKey)),
    [okr, selectedKey],
  );
  const stats = useMemo(() => monthStats(state.days, view.y, view.m), [state.days, view]);
  const editableFrom = editableFromKey(todayKey, config.backfillDays);
  const selectedDate = fromKey(selectedKey);
  const selectedWorkday = isWorkday(selectedDate);
  const selectedLocked = isLockedKey(selectedKey, todayKey, config.backfillDays);
  const selectedInCurrentMonth =
    selectedDate.getFullYear() === fromKey(todayKey).getFullYear() &&
    selectedDate.getMonth() === fromKey(todayKey).getMonth();
  const selectedEditable =
    selectedInCurrentMonth &&
    selectedWorkday &&
    selectedKey <= todayKey &&
    (!selectedLocked || approvalEntered);

  const pushToast = (text: string, tone: ToastTone = 'ok') => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), text, tone });
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  };

  useEffect(() => {
    const midnight = window.setInterval(() => {
      const nextToday = toKey(new Date());
      if (nextToday !== todayKey) {
        setTodayKey(nextToday);
        if (selectedKey > nextToday) setSelectedKey(nextToday);
      }
    }, 60_000);
    return () => window.clearInterval(midnight);
  }, [selectedKey, todayKey]);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (menuOpen && !userMenuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [menuOpen]);

  useEffect(() => {
    if ((page === 'admin' && !isAdmin) || (page === 'team' && !canReviewTeam)) {
      setPage('timesheet');
    }
  }, [page, isAdmin, canReviewTeam]);

  const openDay = (key: string) => {
    setSelectedKey(key);
    setDraft(draftFor(state, key));
    setDirty(false);
    setIssues([]);
    setApprovalEntered(false);
    const date = fromKey(key);
    setView({ y: date.getFullYear(), m: date.getMonth() });
  };

  const selectDate = (key: string) => {
    if (isPastMonthKey(key, todayKey)) {
      pushToast(t('day.previousMonthLocked'), 'warn');
      return;
    }
    if (isFutureMonthKey(key, todayKey) || key > todayKey) {
      pushToast(t('day.futureDateLocked'), 'warn');
      return;
    }
    if (key === selectedKey) return;
    openDay(key);
  };

  const changeMonth = (delta: number) => {
    const next = new Date(view.y, view.m + delta, 1);
    setView({ y: next.getFullYear(), m: next.getMonth() });
  };

  const goToday = () => {
    const now = new Date();
    setView({ y: now.getFullYear(), m: now.getMonth() });
    openDay(toKey(now));
  };

  const patchDraft = (patch: Partial<DayRecord>) => {
    setDraft((current) => ({ ...current, ...patch }));
    setDirty(true);
  };

  const patchLine = (id: string, patch: Partial<ActivityLine>) => {
    setDraft((current) => ({
      ...current,
      lines: current.lines.map((line) => (line.id === id ? { ...line, ...patch } : line)),
    }));
    setDirty(true);
  };

  const addLine = () => {
    if (draft.lines.length >= 20) {
      pushToast(t('day.maxRows'), 'warn');
      return;
    }
    setDraft((current) => ({ ...current, lines: [...current.lines, createLine()] }));
    setDirty(true);
  };

  const removeLine = (id: string) => {
    setDraft((current) => ({
      ...current,
      lines: current.lines.length <= 1 ? current.lines : current.lines.filter((line) => line.id !== id),
    }));
    setDirty(true);
  };

  const saveDay = () => {
    if (!draft.location) {
      pushToast(t('save.locationRequired'), 'error');
      return;
    }
    const found = validateDay(draft);
    setIssues(found);
    if (found.length > 0) {
      pushToast(t('toast.fixIssues'), 'error');
      return;
    }
    const record = { ...draft, savedAt: new Date().toISOString() };
    const nextState = {
      ...state,
      defaultLocation: record.location,
      days: { ...state.days, [record.date]: record },
    };
    setState(nextState);
    persist(nextState);
    setDraft(record);
    setDirty(false);
    pushToast(
      selectedLocked
        ? t('toast.approvalSaved')
        : t('toast.saved', { hours: dayTotal(record).toFixed(1) }),
      'ok',
    );
  };

  const applyCopy = (copy: DayRecord) => {
    setDraft({ ...cloneDay(copy), date: selectedKey, savedAt: null });
    setDirty(true);
    setIssues([]);
    setPendingCopy(null);
    pushToast(t('toast.copied', { date: shortDateLabel(copy.date) }), 'ok');
  };

  const copyPrevious = () => {
    const current = fromKey(selectedKey);
    for (let offset = 1; offset <= 90; offset += 1) {
      const candidate = addDays(current, -offset);
      if (!isWorkday(candidate)) continue;
      const record = state.days[toKey(candidate)];
      if (record && statusOf(record) === 'complete') {
        const workLines = record.lines.filter((line) => line.sourceType === 'manual' && line.hours > 0);
        if (workLines.length > 0) {
          const copy = { ...record, lines: workLines };
          if (draft.lines.some((line) => line.code || line.hours > 0)) setPendingCopy(copy);
          else applyCopy(copy);
          return;
        }
      }
      break;
    }
    pushToast(t('toast.copyUnavailable'), 'warn');
  };

  const clearDay = () => {
    setDraft(blankDay(selectedKey, draft.location, draft.target));
    setDirty(true);
    setIssues([]);
  };

  const shortDateLabel = (key: string) => `${Number(key.slice(5, 7))}/${Number(key.slice(8, 10))}`;

  if (!authed) {
    return (
      <LoginPage
        onLogin={() => setAuthed(true)}
        onFeedback={(content) => setFeedback((current) => [createFeedback(content), ...current])}
      />
    );
  }

  return (
    <div className="app">
      <header className="topbar">
        <a className="brand" href="#" onClick={(event) => event.preventDefault()}>
          <div className="brand-mark" aria-hidden="true">
            <img src={mindigitalMark} alt="" />
          </div>
          <div className="brand-text">
            <h1>{t('app.title')}</h1>
            <p>{t('app.subtitle')}</p>
          </div>
        </a>

        <div className="topbar-right">
          <div className="seg seg-lang" role="group" aria-label={t('app.lang')}>
            <button
              type="button"
              className={lang === 'zh' ? 'is-active' : undefined}
              onClick={() => setLang('zh')}
            >
              中文
            </button>
            <button
              type="button"
              className={lang === 'en' ? 'is-active' : undefined}
              onClick={() => setLang('en')}
            >
              EN
            </button>
          </div>

          {canReviewTeam ? (
            <button
              type="button"
              className={`btn ${page === 'team' ? 'btn-brand' : 'btn-ghost'} nav-team-link`}
              onClick={() => setPage(page === 'team' ? 'timesheet' : 'team')}
            >
              {page === 'team' ? t('nav.backTimesheet') : t('nav.team')}
            </button>
          ) : null}

          {isAdmin ? (
            <button
              type="button"
              className="btn btn-brand nav-admin-link"
              onClick={() => setPage(page === 'admin' ? 'timesheet' : 'admin')}
            >
              {page === 'admin' ? t('nav.timesheet') : t('nav.admin')}
            </button>
          ) : null}

          <a
            className="btn btn-ghost manual-link"
            href="https://timesheet.huojintech.com/manual.html"
            target="_blank"
            rel="noopener"
            title={t('nav.guide')}
          >
            <span className="manual-link-icon" aria-hidden="true">
              <Icon.FileText size={15} />
            </span>
            <span className="manual-link-label">{t('nav.guide')}</span>
          </a>

          <div className="user-menu-wrap" ref={userMenuRef}>
            <button
              type="button"
              className="user-chip"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((current) => !current)}
            >
              <span className="avatar">{currentUser?.name.slice(0, 1)}</span>
              <div>
                <strong>{currentUser?.name}</strong>
                <span>{t(`role.${currentUser?.role ?? 'employee'}`)}</span>
              </div>
              <Icon.ChevronDown size={13} />
            </button>
            {menuOpen ? (
              <div className="user-menu" role="menu">
                <button type="button" role="menuitem">
                  <span className="user-menu-icon">
                    <Icon.Lock size={15} />
                  </span>
                  {t('user.changePassword')}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="is-danger"
                  onClick={() => {
                    setMenuOpen(false);
                    setAuthed(false);
                    setPage('timesheet');
                  }}
                >
                  <span className="user-menu-icon">
                    <Icon.LogOut size={15} />
                  </span>
                  {t('user.logout')}
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </header>

      {page === 'timesheet' ? (
        <>
          <div className="banner">
            <div className="banner-left">
              <span className="banner-dot" aria-hidden="true" />
              <strong>{t('banner.reminder')}</strong>
              <span>{t('banner.currentText')}</span>
            </div>
            <div className="banner-right">
              {formatMonth(view.y, view.m, lang)} · {t('banner.hoursSummary', { complete: stats.completeDays, workdays: stats.workdays })}
            </div>
          </div>

          <main className="layout">
            <Calendar
              year={view.y}
              month={view.m}
              selectedKey={selectedKey}
              todayKey={todayKey}
              editableFrom={editableFrom}
              backfillDays={config.backfillDays}
              days={state.days}
              onSelect={selectDate}
              onPrev={() => changeMonth(-1)}
              onNext={() => changeMonth(1)}
              onToday={goToday}
            />

            <div className="workspace">
              {selectedLocked && !approvalEntered ? (
                <section className="card editor">
                  <header className="editor-top">
                    <div className="editor-title">
                      <span className="editor-kicker">{t('editor.kicker')}</span>
                      <h2>{formatDateLabel(selectedKey, lang)}</h2>
                    </div>
                  </header>
                  <section className="approval-gate">
                    <span className="approval-gate-kicker">{t('approval.timeExpired')}</span>
                    <h3 className="approval-gate-title">{t('approval.lockedMessage')}</h3>
                    <div className="approval-gate-actions">
                      <button type="button" className="btn btn-brand" onClick={() => setApprovalEntered(true)}>
                        {t('approval.open')}
                      </button>
                    </div>
                  </section>
                </section>
              ) : (
                <DayEditor
                  draft={draft}
                  activities={activities}
                  krOptions={krOptions}
                  requirements={REQUIREMENTS}
                  locations={config.locations}
                  status={statusOf(draft)}
                  dirty={dirty}
                  issues={issues.map((issue) => t(issue.key, issue.vars))}
                  editable={selectedEditable}
                  nonWorkday={!selectedWorkday}
                  onChange={patchDraft}
                  onLineChange={patchLine}
                  onAddLine={addLine}
                  onRemoveLine={removeLine}
                  onSave={saveDay}
                  onCopyPrevious={copyPrevious}
                  onClear={clearDay}
                />
              )}
            </div>
          </main>
        </>
      ) : page === 'team' && canReviewTeam ? (
        <TeamPage
          organization={organization}
          currentUserId={currentUser?.id ?? ''}
        />
      ) : isAdmin ? (
        <main>
          <AdminPage
            users={users}
            config={config}
            days={state.days}
            year={view.y}
            month={view.m}
            feedback={feedback}
            organization={organization}
            okr={okr}
            onUsersChange={(next) => {
              setUsers(next);
              saveUsers(next);
            }}
            onConfigChange={(next) => {
              setConfig(next);
              saveConfig(next);
            }}
            onFeedbackChange={setFeedback}
            onOrganizationChange={setOrganization}
            onOkrChange={setOkr}
          />
        </main>
      ) : null}

      <Toast toast={toast} />

      {pendingCopy ? (
        <Modal
          title={t('copy.confirmTitle')}
          width={460}
          onClose={() => setPendingCopy(null)}
          footer={
            <>
              <button type="button" className="btn btn-ghost" onClick={() => setPendingCopy(null)}>
                {t('btn.cancel')}
              </button>
              <button type="button" className="btn btn-brand" onClick={() => applyCopy(pendingCopy)}>
                {t('copy.confirmAction')}
              </button>
            </>
          }
        >
          <p className="modal-copy">{t('copy.confirmBody')}</p>
        </Modal>
      ) : null}
    </div>
  );
}

function formatDateLabel(key: string, lang: 'zh' | 'en'): string {
  const date = fromKey(key);
  if (lang === 'en') {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      weekday: 'long',
    });
  }
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 周${'日一二三四五六'[date.getDay()]}`;
}
