import { useMemo } from 'react';
import { useI18n } from './i18n';
import { fromKey } from './lib/date';
import {
  buildPreviousWeek,
  previousWeekStartKey,
  type FillStatus,
} from './lib/team';
import type { OrganizationState } from './lib/organization';

const WEEKDAY_LABELS = {
  zh: ['周日', '周一', '周二', '周三', '周四', '周五', '周六'],
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
};

const STATUS_LABELS: Record<FillStatus, { zh: string; en: string }> = {
  complete: { zh: '已完成', en: 'Complete' },
  partial: { zh: '部分完成', en: 'Partial' },
  empty: { zh: '未完成', en: 'Missing' },
};

function rangeLabel(startKey: string, endKey: string, lang: 'zh' | 'en'): string {
  const start = fromKey(startKey);
  const end = fromKey(endKey);
  if (lang === 'zh') {
    return `${start.getMonth() + 1}月${start.getDate()}日 – ${end.getMonth() + 1}月${end.getDate()}日`;
  }
  const formatter = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
  return `${formatter.format(start)} – ${formatter.format(end)}`;
}

interface Props {
  organization: OrganizationState;
  currentUserId: string;
}

export default function TeamPage({ organization, currentUserId }: Props) {
  const { lang } = useI18n();
  const week = useMemo(
    () => buildPreviousWeek(organization, currentUserId, previousWeekStartKey()),
    [organization, currentUserId],
  );
  const scopeLabel =
    week.scopeNames.length > 0
      ? week.scopeNames.join(lang === 'zh' ? '、' : ' / ')
      : lang === 'zh'
        ? '未分配 Review 范围'
        : 'No review scope';

  return (
    <main className="team-page">
      <div className="team-page-inner">
        <header className="team-simple-head">
          <div>
            <h1>{lang === 'zh' ? '团队工时' : 'Team hours'}</h1>
            <p>
              {lang === 'zh'
                ? `仅查看${scopeLabel}上一周的工时数量与填写状态。`
                : `Previous-week hours and submission status for ${scopeLabel}.`}
            </p>
          </div>
          <div className="team-period">
            <span>{lang === 'zh' ? '上一周' : 'Previous week'}</span>
            <strong>{rangeLabel(week.start, week.end, lang)}</strong>
          </div>
        </header>

        <section className="card team-simple-card">
          <div className="team-report-head">
            <div>{lang === 'zh' ? '组员' : 'Member'}</div>
            <div>{lang === 'zh' ? '业务线 · 产品 · 投入目的' : 'Business line · Product · Purpose'}</div>
            <div>{lang === 'zh' ? '每日填写状态' : 'Daily status'}</div>
          </div>

          {week.members.map((member) => (
            <article className="team-report-row" key={member.member.id}>
              <div className="team-member-block">
                <span className="team-member-avatar">{member.member.name.slice(0, 1)}</span>
                <span>
                  <strong>{member.member.name}</strong>
                  <small>{member.member.department}</small>
                </span>
              </div>

              <section className="team-report-section">
                <div className="team-mobile-label">
                  {lang === 'zh' ? '业务线 · 产品 · 投入目的' : 'Business line · Product · Purpose'}
                </div>
                <div className="team-work-total-list">
                  {member.activityTotals.map((item) => (
                    <div className="team-work-total" key={item.code}>
                      <span>{item.businessLine}</span>
                      <i>·</i>
                      <span>{item.product}</span>
                      <i>·</i>
                      <span>{item.purpose}</span>
                      <strong>{item.hours}h</strong>
                    </div>
                  ))}
                </div>
              </section>

              <section className="team-report-section">
                <div className="team-mobile-label">
                  {lang === 'zh' ? '每日填写状态' : 'Daily status'}
                </div>
                <div className="team-status-list">
                  {member.days.map((day) => {
                    const date = fromKey(day.date);
                    return (
                      <span className={`team-fill-status is-${day.status}`} key={day.date}>
                        <small>
                          {WEEKDAY_LABELS[lang][date.getDay()]} {date.getMonth() + 1}/{date.getDate()}
                        </small>
                        <strong>{STATUS_LABELS[day.status][lang]}</strong>
                      </span>
                    );
                  })}
                </div>
              </section>
            </article>
          ))}
          {week.members.length === 0 ? (
            <div className="team-report-empty">
              {lang === 'zh' ? '上一周没有可查看的组员。' : 'No team members for the previous week.'}
            </div>
          ) : null}
        </section>
      </div>
    </main>
  );
}
