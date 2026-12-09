import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from './i18n';
import { NO_KR_ID, type KeyResultOption } from './lib/okr';
import { Icon } from './ui';

interface Props {
  index: number;
  value: string;
  options: KeyResultOption[];
  onChange: (option: KeyResultOption | null) => void;
  disabled?: boolean;
  invalid?: boolean;
  fallbackLabel?: string;
}

function positionStyle(trigger: HTMLButtonElement): CSSProperties {
  const rect = trigger.getBoundingClientRect();
  const scale =
    trigger.offsetWidth > 0
      ? Math.min(4, Math.max(0.25, rect.width / trigger.offsetWidth))
      : 1;
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const width = Math.min(430, viewportWidth - 24);
  const visualWidth = width * scale;
  const below = Math.max(0, viewportHeight - rect.bottom - 12);
  const above = Math.max(0, rect.top - 12);
  const placeBelow = below >= 190 || below >= above;
  return {
    position: 'fixed',
    left:
      Math.min(Math.max(12, rect.left), Math.max(12, viewportWidth - visualWidth - 12)) /
      scale,
    width,
    maxHeight: Math.max(120, placeBelow ? below : above) / scale,
    ...(placeBelow
      ? { top: (rect.bottom + 6) / scale }
      : { bottom: (viewportHeight - rect.top + 6) / scale }),
  };
}

export default function KrPicker({
  index,
  value,
  options,
  onChange,
  disabled = false,
  invalid = false,
  fallbackLabel = '',
}: Props) {
  const { t } = useI18n();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [style, setStyle] = useState<CSSProperties>({});

  const selected = options.find((option) => option.id === value);
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return needle
      ? options.filter(
          (option) =>
            option.title.toLowerCase().includes(needle) ||
            option.code.toLowerCase().includes(needle),
        )
      : options;
  }, [options, query]);

  const display = selected
    ? selected.label
    : value === NO_KR_ID
      ? t('field.noKr')
      : fallbackLabel;
  const rowCount = filtered.length + 1;

  const reposition = () => {
    if (triggerRef.current) setStyle(positionStyle(triggerRef.current));
  };

  useLayoutEffect(() => {
    if (open) reposition();
    // Position is derived from the trigger.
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
    // Position is derived from the trigger.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const close = () => {
    setOpen(false);
    setQuery('');
    setActive(0);
  };

  const chooseNoRelation = () => {
    onChange(null);
    close();
  };

  const choose = (option: KeyResultOption) => {
    onChange(option);
    close();
  };

  const onSearchKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActive((current) => Math.min(rowCount - 1, current + 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((current) => (current <= 0 ? Math.max(0, rowCount - 1) : current - 1));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (active === 0) chooseNoRelation();
      else if (filtered[active - 1]) choose(filtered[active - 1]);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      close();
    }
  };

  return (
    <div className="req-picker kr-picker">
      <button
        ref={triggerRef}
        type="button"
        className={`input act-trigger req-trigger kr-trigger${open ? ' is-open' : ''}${
          invalid ? ' is-missing' : ''
        }`}
        aria-label={t('field.krAria', { n: index + 1 })}
        aria-haspopup="listbox"
        aria-expanded={open}
        title={display}
        disabled={disabled}
        onClick={() => {
          setQuery('');
          const selectedIndex = options.findIndex((option) => option.id === value);
          setActive(value === NO_KR_ID ? 0 : selectedIndex >= 0 ? selectedIndex + 1 : 0);
          setOpen((current) => !current);
        }}
      >
        <span className={display ? 'act-selected' : 'act-placeholder'}>
          {display || t('field.krPlaceholder')}
        </span>
        <Icon.ChevronDown size={13} className="act-chevron" />
      </button>

      {open
        ? createPortal(
            <div
              ref={popRef}
              className="act-pop is-floating req-pop kr-pop"
              style={style}
              role="listbox"
              aria-label={t('field.krOptions')}
            >
              <div className="act-search">
                <input
                  ref={searchRef}
                  className="act-search-input"
                  value={query}
                  placeholder={t('field.searchKr')}
                  aria-label={t('field.searchKr')}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setActive(0);
                  }}
                  onKeyDown={onSearchKeyDown}
                />
              </div>
              <div className="act-list req-list">
                <button
                  type="button"
                  role="option"
                  aria-selected={value === NO_KR_ID}
                  className={`act-option req-option kr-option-none${active === 0 ? ' is-active' : ''}`}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={chooseNoRelation}
                >
                  <span className="req-option-text">{t('field.noKr')}</span>
                </button>
                {filtered.map((option, optionIndex) => (
                  <button
                    key={option.id}
                    type="button"
                    role="option"
                    aria-selected={value === option.id}
                    className={`act-option req-option${active === optionIndex + 1 ? ' is-active' : ''}`}
                    title={option.label}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => choose(option)}
                  >
                    <span className="req-option-text">{option.label}</span>
                  </button>
                ))}
                {filtered.length === 0 && query ? (
                  <p className="act-empty">{t('field.noKrOption')}</p>
                ) : null}
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
