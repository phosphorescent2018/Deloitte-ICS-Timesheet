import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from './i18n';
import type { ActivityCode } from './lib/config';

interface Props {
  index: number;
  value: string;
  activities: ActivityCode[];
  onChange: (code: string) => void;
  disabled?: boolean;
  invalid?: boolean;
}

function positionStyle(trigger: HTMLButtonElement): CSSProperties {
  const rect = trigger.getBoundingClientRect();
  const offsetWidth = trigger.offsetWidth;
  const scale = offsetWidth > 0 ? Math.min(4, Math.max(0.25, rect.width / offsetWidth)) : 1;
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const width = Math.min(360, viewportWidth - 24);
  const visualWidth = width * scale;
  const left =
    Math.min(Math.max(12, rect.left), Math.max(12, viewportWidth - visualWidth - 12)) / scale;
  const below = Math.max(0, viewportHeight - rect.bottom - 12);
  const above = Math.max(0, rect.top - 12);
  const placeBelow = below >= 180 || below >= above;
  const available = Math.max(120, placeBelow ? below : above);

  return {
    position: 'fixed',
    left,
    width,
    maxHeight: available / scale,
    ...(placeBelow
      ? { top: (rect.bottom + 6) / scale }
      : { bottom: (viewportHeight - rect.top + 6) / scale }),
  };
}

export default function ActivityPicker({
  index,
  value,
  activities,
  onChange,
  disabled = false,
  invalid = false,
}: Props) {
  const { t } = useI18n();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [style, setStyle] = useState<CSSProperties>({});

  const selected = activities.find((item) => item.code === value);

  const groups = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const filtered = needle
      ? activities.filter((item) => item.code.toLowerCase().includes(needle))
      : activities;
    const order: string[] = [];
    filtered.forEach((item) => {
      if (!order.includes(item.category)) order.push(item.category);
    });
    return order.map((category) => ({
      category,
      items: filtered.filter((item) => item.category === category),
    }));
  }, [activities, query]);

  const reposition = () => {
    if (triggerRef.current) setStyle(positionStyle(triggerRef.current));
  };

  useLayoutEffect(() => {
    if (open) reposition();
    // Position is derived from the trigger and does not need to be a dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const focusTimer = window.setTimeout(() => searchRef.current?.focus(), 0);
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!triggerRef.current?.contains(target) && !popRef.current?.contains(target)) {
        setOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    const onViewport = () => reposition();
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onViewport);
    window.addEventListener('scroll', onViewport, true);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onViewport);
      window.removeEventListener('scroll', onViewport, true);
    };
    // Position is derived from the trigger and does not need to be a dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <div className="act-picker">
      <button
        ref={triggerRef}
        type="button"
        className={`input act-trigger${open ? ' is-open' : ''}${invalid ? ' is-missing' : ''}`}
        aria-label={`第 ${index + 1} 行工作项`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-invalid={invalid}
        disabled={disabled}
        onClick={() => {
          setQuery('');
          setOpen((current) => !current);
        }}
      >
        {value ? (
          <span className="act-selected">{selected?.code ?? value}</span>
        ) : (
          <span className="act-placeholder">{t('picker.placeholder')}</span>
        )}
        <svg
          className="act-chevron"
          width="13"
          height="13"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open
        ? createPortal(
            <div
              ref={popRef}
              className="act-pop is-floating"
              style={style}
              role="listbox"
              aria-label="工作项选项"
            >
              <div className="act-search">
                <input
                  ref={searchRef}
                  className="act-search-input"
                  value={query}
                  placeholder={t('picker.search')}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </div>
              <div className="act-list">
                {groups.map((group) => (
                  <div className="act-group" key={group.category}>
                    <div className="act-group-title">{group.category}</div>
                    {group.items.map((item) => (
                      <button
                        key={item.code}
                        type="button"
                        role="option"
                        aria-selected={item.code === value}
                        className={`act-option${item.code === value ? ' is-active' : ''}`}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => {
                          onChange(item.code);
                          setOpen(false);
                          setQuery('');
                        }}
                      >
                        <span className="act-code">{item.code}</span>
                      </button>
                    ))}
                  </div>
                ))}
                {groups.length === 0 ? (
                  <p className="act-empty">{t('picker.empty', { query })}</p>
                ) : null}
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
