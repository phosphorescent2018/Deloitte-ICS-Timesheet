import { formatMonth, useI18n, weekdayLabels } from './i18n';
import { dayTotal, statusOf, type DayRecord } from './lib/model';
import {
  fromKey,
  isLockedKey,
  isWeekend,
  monthGrid,
  toKey,
} from './lib/date';
import { holidayInfo, isWorkday, makeupWorkdayInfo } from './lib/holidays';
import { Icon } from './ui';

interface Props {
  year: number;
  month: number;
  selectedKey: string;
  todayKey: string;
  editableFrom: string;
  backfillDays: number;
  days: Record<string, DayRecord>;
  onSelect: (key: string) => void;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
}

export default function Calendar({
  year,
  month,
  selectedKey,
  todayKey,
  editableFrom,
  backfillDays,
  days,
  onSelect,
  onPrev,
  onNext,
  onToday,
}: Props) {
  const { t, lang } = useI18n();
  const grid = monthGrid(year, month);
  const today = fromKey(todayKey);

  return (
    <section className="card calendar">
      <header className="cal-head">
        <h2>{formatMonth(year, month, lang)}</h2>
        <div className="cal-nav" role="group" aria-label={t('cal.changeMonth')}>
          <button type="button" className="cal-nav-btn" onClick={onPrev} aria-label={t('cal.prev')}>
            <Icon.ChevronLeft size={15} />
          </button>
          <button type="button" className="cal-today-btn" onClick={onToday}>
            {t('cal.today')}
          </button>
          <button type="button" className="cal-nav-btn" onClick={onNext} aria-label={t('cal.next')}>
            <Icon.ChevronRight size={15} />
          </button>
        </div>
      </header>

      <div className="cal-weekdays">
        {weekdayLabels(lang).map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>

      <div className="cal-grid">
        {grid.map((date) => {
          const key = toKey(date);
          const record = days[key];
          const total = dayTotal(record);
          const status = statusOf(record);
          const locked = isLockedKey(key, todayKey, backfillDays);
          const holiday = holidayInfo(key);
          const makeup = makeupWorkdayInfo(key);
          const workday = isWorkday(date) && !(!isWeekend(date) && holiday);
          const weekend = isWeekend(date) && !makeup;
          const inMonth = date.getMonth() === month && date.getFullYear() === year;
          const inCurrentMonth =
            date.getFullYear() === today.getFullYear() && date.getMonth() === today.getMonth();
          const selectable = inMonth && inCurrentMonth && key <= todayKey;
          const inEditableWindow = key >= editableFrom && key <= todayKey;
          const classes = ['cal-day'];

          if (!inMonth) classes.push('is-out');
          if (holiday) classes.push('is-holiday');
          else if (weekend) classes.push('is-weekend');
          if (!workday) classes.push('is-non-working');
          if (!selectable) classes.push('is-unavailable');
          if (workday) classes.push('is-workday');
          if (status === 'complete') classes.push('is-done');
          if (status === 'partial') classes.push('is-partial');
          if (status === 'empty' && workday && inEditableWindow) classes.push('is-unfilled');
          if (status === 'empty' && workday && key < todayKey) classes.push('is-past-empty');
          if (locked) classes.push('is-locked');
          if (workday && !locked && inCurrentMonth) classes.push('is-editable');
          if (key === todayKey) classes.push('is-today');
          if (key === selectedKey) classes.push('is-selected');

          const title = !workday
            ? `${key} · ${t('cal.nonWorking')}`
            : total > 0
              ? `${key} · ${total.toFixed(1)}h`
              : `${key} · ${t('status.empty')}`;

          return (
            <button
              key={key}
              type="button"
              className={classes.join(' ')}
              onClick={() => selectable && onSelect(key)}
              title={title}
              aria-label={title}
              aria-pressed={key === selectedKey}
              data-date={key}
              disabled={!selectable}
            >
              <span className="cal-num">{date.getDate()}</span>
              {locked && workday ? (
                <span className="cal-lock" aria-hidden="true">
                  <Icon.Lock size={9} />
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="cal-legend">
        <span className="legend-item">
          <i className="swatch swatch-empty" />
          {t('legend.unfinished')}
        </span>
        <span className="legend-item">
          <i className="swatch swatch-partial" />
          {t('legend.partial')}
        </span>
        <span className="legend-item">
          <i className="swatch swatch-done" />
          {t('legend.completed')}
        </span>
        <span className="legend-item">
          <i className="swatch swatch-today" />
          {t('legend.today')}
        </span>
        <span className="legend-item">
          <i className="swatch swatch-selected" />
          {t('legend.selected')}
        </span>
        <span className="legend-item">
          <i className="legend-lock" aria-hidden="true">
            <Icon.Lock size={11} />
          </i>
          {t('legend.locked')}
        </span>
      </div>
    </section>
  );
}
