import { useEffect, useState } from 'react';
import ActivityPicker from './ActivityPicker';
import KrPicker from './KrPicker';
import LocationPicker from './LocationPicker';
import RequirementPicker from './RequirementPicker';
import { formatLongDate, useI18n } from './i18n';
import type { LocationOption } from './lib/catalog';
import type { ActivityCode } from './lib/config';
import type { ActivityLine, DayRecord, DayStatus } from './lib/model';
import {
  NO_KR_ID,
  NO_RELATION_OKR_SNAPSHOT,
  type KeyResultOption,
} from './lib/okr';
import type { RequirementOption } from './lib/requirements';
import { Icon, StatusPill } from './ui';

interface Props {
  draft: DayRecord;
  activities: ActivityCode[];
  krOptions: KeyResultOption[];
  requirements: RequirementOption[];
  locations: LocationOption[];
  status: DayStatus;
  dirty: boolean;
  issues: string[];
  editable: boolean;
  nonWorkday: boolean;
  onChange: (patch: Partial<DayRecord>) => void;
  onLineChange: (id: string, patch: Partial<ActivityLine>) => void;
  onAddLine: () => void;
  onRemoveLine: (id: string) => void;
  onSave: () => void;
  onCopyPrevious: () => void;
  onClear: () => void;
}

export default function DayEditor({
  draft,
  activities,
  krOptions,
  requirements,
  locations,
  status,
  dirty,
  issues,
  editable,
  nonWorkday,
  onChange,
  onLineChange,
  onAddLine,
  onRemoveLine,
  onSave,
  onCopyPrevious,
  onClear,
}: Props) {
  const { t, lang } = useI18n();
  const [hourText, setHourText] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setHourText({});
  }, [draft.date]);

  const commitHours = (line: ActivityLine, raw: string) => {
    setHourText((current) => ({ ...current, [line.id]: raw }));
    if (raw.trim() === '') {
      onLineChange(line.id, { hours: 0 });
      return;
    }
    const parsed = Number(raw);
    if (Number.isFinite(parsed)) {
      const rounded = Math.round(parsed * 2) / 2;
      onLineChange(line.id, { hours: rounded });
    }
  };

  const locationMissing = !draft.location;
  const total = draft.lines.reduce((sum, line) => sum + (Number.isFinite(line.hours) ? line.hours : 0), 0);

  return (
    <section className="card editor">
      <header className="editor-top">
        <div className="editor-title">
          <span className="editor-kicker">{t('editor.kicker')}</span>
          <h2>{formatLongDate(draft.date, lang)}</h2>
        </div>
        <div className="editor-top-right">
          <StatusPill status={status} />
          <button type="button" className="link-btn" onClick={onClear} disabled={!editable}>
            {t('editor.clear')}
          </button>
        </div>
      </header>

      {nonWorkday ? (
        <section className="approval-gate non-workday-gate">
          <h3 className="approval-gate-title">{t('day.nonWorkday')}</h3>
        </section>
      ) : (
        <div>
          <div className="sheet-location-block">
            <div className="sheet-location-head">
              <label className="sheet-location-title">
                <span className="required-mark" aria-hidden="true">
                  *
                </span>
                {t('field.workLocation')}
              </label>
            </div>
            <div className="sheet-location-row">
              <div className={`sheet-location-field${locationMissing ? ' is-missing' : ''}`}>
                <Icon.MapPin size={14} className="sheet-location-icon" />
                <LocationPicker
                  value={draft.location}
                  options={locations}
                  disabled={!editable}
                  onChange={(location) => onChange({ location })}
                />
              </div>
            </div>
          </div>

          <div className="sheet">
            <div className="sheet-scroll">
              <div className="sheet-head">
                <div className="sh-activity">
                  <span className="required-mark">*</span>
                  {t('th.activity')}
                </div>
                <div className="sh-kr">
                  <span className="required-mark">*</span>
                  {t('th.kr')}
                </div>
                <div className="sh-date">
                  <span className="required-mark">*</span>
                  {t('field.hours')}
                </div>
                <div className="sh-requirement">{t('field.requirement')}</div>
                <div className="sh-remark">{t('field.remark')}</div>
                <div className="sh-op">{t('th.operation')}</div>
              </div>

              {draft.lines.map((line, index) => {
                const locked = !editable || line.sourceType === 'leave_sync';
                return (
                  <div className="sheet-row line-row" key={line.id}>
                    <div className="cell-activity">
                      <ActivityPicker
                        index={index}
                        value={line.code}
                        activities={activities}
                        disabled={locked}
                        invalid={!line.code && line.hours > 0}
                        onChange={(code) => onLineChange(line.id, { code })}
                      />
                    </div>
                    <div className="cell-value cell-kr">
                      <KrPicker
                        index={index}
                        value={line.krId}
                        options={krOptions}
                        disabled={locked}
                        fallbackLabel={
                          line.krId && line.krId !== NO_KR_ID
                            ? `${line.krTitle}(${line.krCode})`
                            : ''
                        }
                        invalid={
                          line.sourceType === 'manual' &&
                          (Boolean(line.code) || line.hours > 0) &&
                          !line.krId
                        }
                        onChange={(option) =>
                          onLineChange(line.id, option ? option.snapshot : NO_RELATION_OKR_SNAPSHOT)
                        }
                      />
                    </div>
                    <div className="cell-value">
                      <div className="hours-field">
                        <input
                          className={`input input-num${!line.hours ? ' is-missing' : ''}`}
                          type="text"
                          inputMode="decimal"
                          placeholder="0"
                          value={hourText[line.id] ?? (line.hours ? String(line.hours) : '')}
                          aria-label={t('field.hoursAria', { n: index + 1 })}
                          aria-required="true"
                          aria-invalid={!line.hours}
                          disabled={locked}
                          onChange={(event) => commitHours(line, event.target.value)}
                        />
                        <span className="unit">h</span>
                      </div>
                    </div>
                    <div className="cell-value">
                      <RequirementPicker
                        index={index}
                        value={line.requirementTitle}
                        options={requirements}
                        disabled={locked}
                        onChange={(option) =>
                          onLineChange(line.id, {
                            requirementId: option?.id ?? '',
                            requirementTitle: option?.title ?? '',
                          })
                        }
                      />
                    </div>
                    <div className="cell-value">
                      <input
                        className="input"
                        value={line.remark}
                        placeholder={t('field.optional')}
                        aria-label={t('field.remarkAria', { n: index + 1 })}
                        disabled={locked}
                        maxLength={500}
                        onChange={(event) => onLineChange(line.id, { remark: event.target.value })}
                      />
                    </div>
                    <div className="cell-ops">
                      <button
                        type="button"
                        className="icon-btn icon-btn-danger"
                        title={t('btn.removeLine')}
                        disabled={locked || draft.lines.length <= 1}
                        onClick={() => onRemoveLine(line.id)}
                      >
                        −
                      </button>
                    </div>
                  </div>
                );
              })}

              <div className="sheet-add">
                <button
                  type="button"
                  className="add-line"
                  title={t('btn.addLine')}
                  onClick={onAddLine}
                  disabled={!editable}
                >
                  +
                </button>
                <span>{t('btn.addLine')}</span>
                <button
                  type="button"
                  className={`copy-previous-day${copied ? ' is-success' : ''}`}
                  disabled={!editable}
                  onClick={() => {
                    onCopyPrevious();
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 1400);
                  }}
                >
                  {copied ? <Icon.Check size={16} /> : <Icon.Copy size={16} />}
                  <span>{copied ? t('btn.copied') : t('btn.copyPrevious')}</span>
                </button>
              </div>
            </div>
          </div>

          {issues.length > 0 ? (
            <div className="editor-alert" role="alert">
              <Icon.Alert size={15} />
              <ul>
                {issues.map((issue) => (
                  <li key={issue}>{issue}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <footer className="editor-foot">
            <div className="foot-meta">
              {dirty ? (
                <span className="dirty-flag">{t('foot.unsaved')}</span>
              ) : (
                <span>{t('foot.hoursSummary', { total: total.toFixed(1) })}</span>
              )}
            </div>
            <div className="foot-actions">
              {locationMissing ? (
                <span className="save-hint">{t('save.locationRequired')}</span>
              ) : null}
              <button
                type="button"
                className="btn btn-brand"
                onClick={onSave}
                disabled={!editable || locationMissing}
              >
                {t('btn.save')}
              </button>
            </div>
          </footer>
        </div>
      )}
    </section>
  );
}
