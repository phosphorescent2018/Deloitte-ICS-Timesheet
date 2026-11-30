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
import type { RequirementOption } from './lib/requirements';
import { Icon } from './ui';

interface Props {
  index: number;
  value: string;
  options: RequirementOption[];
  onChange: (option: RequirementOption | null) => void;
  disabled?: boolean;
}

function positionStyle(trigger: HTMLButtonElement): CSSProperties {
  const rect = trigger.getBoundingClientRect();
  const scale =
    trigger.offsetWidth > 0
      ? Math.min(4, Math.max(0.25, rect.width / trigger.offsetWidth))
      : 1;
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const width = Math.min(360, viewportWidth - 24);
  const visualWidth = width * scale;
  const below = Math.max(0, viewportHeight - rect.bottom - 12);
  const above = Math.max(0, rect.top - 12);
  const placeBelow = below >= 180 || below >= above;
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

export default function RequirementPicker({
  index,
  value,
  options,
  onChange,
  disabled = false,
}: Props) {
  const { t } = useI18n();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(-1);
  const [style, setStyle] = useState<CSSProperties>({});

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return needle
      ? options.filter((option) => option.title.toLowerCase().includes(needle))
      : options;
  }, [options, query]);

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

  const choose = (option: RequirementOption) => {
    onChange(option);
    setOpen(false);
    setQuery('');
    setActive(-1);
  };

  const onSearchKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActive((current) => Math.min(filtered.length - 1, current + 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((current) => (current <= 0 ? Math.max(0, filtered.length - 1) : current - 1));
    } else if (event.key === 'Enter' && active >= 0 && filtered[active]) {
      event.preventDefault();
      choose(filtered[active]);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
    }
  };

  return (
    <div className="req-picker act-picker">
      <button
        ref={triggerRef}
        type="button"
        className={`input act-trigger req-trigger${open ? ' is-open' : ''}`}
        aria-label={`第 ${index + 1} 行需求`}
        aria-haspopup="listbox"
        aria-expanded={open}
        title={value}
        disabled={disabled}
        onClick={() => {
          setQuery('');
          setActive(-1);
          setOpen((current) => !current);
        }}
      >
        <span className={value ? 'act-selected' : 'act-placeholder'}>
          {value || t('field.optional')}
        </span>
        <Icon.ChevronDown size={13} className="act-chevron" />
      </button>
      {value && !disabled ? (
        <button
          type="button"
          className="req-clear"
          title="清除需求"
          aria-label="清除需求"
          onClick={() => {
            onChange(null);
            setOpen(false);
          }}
        >
          ×
        </button>
      ) : null}

      {open
        ? createPortal(
            <div
              ref={popRef}
              className="act-pop is-floating req-pop"
              style={style}
              role="listbox"
              aria-label="需求选项"
            >
              <div className="act-search">
                <input
                  ref={searchRef}
                  className="act-search-input"
                  value={query}
                  placeholder={t('field.searchRequirement')}
                  aria-label={t('field.searchRequirement')}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setActive(-1);
                  }}
                  onKeyDown={onSearchKeyDown}
                />
              </div>
              <div className="act-list req-list">
                {filtered.map((option, optionIndex) => (
                  <button
                    key={option.id}
                    type="button"
                    role="option"
                    aria-selected={optionIndex === active}
                    className={`act-option req-option${optionIndex === active ? ' is-active' : ''}`}
                    title={option.title}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => choose(option)}
                  >
                    <span className="req-option-text">{option.title}</span>
                  </button>
                ))}
                {filtered.length === 0 ? (
                  <p className="act-empty">{t('field.noRequirement')}</p>
                ) : null}
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
