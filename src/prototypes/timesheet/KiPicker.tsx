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
import type { KiOption } from './lib/ki';
import { Icon } from './ui';

interface Props {
  value: string;
  options: KiOption[];
  onChange: (id: string) => void;
  disabled?: boolean;
}

function positionStyle(trigger: HTMLButtonElement): CSSProperties {
  const rect = trigger.getBoundingClientRect();
  const offsetWidth = trigger.offsetWidth;
  const scale = offsetWidth > 0 ? Math.min(4, Math.max(0.25, rect.width / offsetWidth)) : 1;
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const width = Math.min(500, viewportWidth - 24);
  const visualWidth = width * scale;
  const left =
    Math.min(Math.max(12, rect.left), Math.max(12, viewportWidth - visualWidth - 12)) / scale;
  const below = Math.max(0, viewportHeight - rect.bottom - 12);
  const above = Math.max(0, rect.top - 12);
  const placeBelow = below >= 220 || below >= above;
  const available = Math.max(180, placeBelow ? below : above);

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

export default function KiPicker({ value, options, onChange, disabled = false }: Props) {
  const { t, lang } = useI18n();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [style, setStyle] = useState<CSSProperties>({});
  const selected = options.find((option) => option.id === value);

  const groups = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const available = options.filter((option) => option.active);
    const filtered = needle
      ? available.filter((option) =>
          [
            option.title,
            option.titleZh,
            option.keyResult,
            option.keyResultZh,
            option.objective,
            option.objectiveZh,
          ]
            .join(' ')
            .toLowerCase()
            .includes(needle),
        )
      : available;
    const order: string[] = [];
    filtered.forEach((option) => {
      if (!order.includes(option.objectiveZh)) order.push(option.objectiveZh);
    });
    return order.map((objectiveZh) => ({
      option: filtered.find((option) => option.objectiveZh === objectiveZh) as KiOption,
      items: filtered.filter((option) => option.objectiveZh === objectiveZh),
    }));
  }, [options, query]);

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

  const choose = (id: string) => {
    onChange(id);
    setOpen(false);
    setQuery('');
  };

  return (
    <div className="ki-picker">
      <div className="ki-control">
        <button
          ref={triggerRef}
          type="button"
          className={`act-trigger ki-trigger${open ? ' is-open' : ''}${selected ? ' has-value' : ''}`}
          aria-label={t('ki.triggerAria')}
          aria-haspopup="listbox"
          aria-expanded={open}
          disabled={disabled}
          onClick={() => {
            setQuery('');
            setOpen((current) => !current);
          }}
        >
          <span className="ki-badge">KI</span>
          <span className="ki-current">
            {selected ? (
              <strong title={lang === 'zh' ? selected.titleZh : selected.title}>
                {lang === 'zh' ? selected.titleZh : selected.title}
                {!selected.active ? ` · ${t('ki.inactive')}` : ''}
              </strong>
            ) : (
              <span>{t('ki.placeholder')}</span>
            )}
          </span>
          <Icon.ChevronDown size={13} className="ki-chevron" />
        </button>
        {selected && !disabled ? (
          <button
            type="button"
            className="ki-clear"
            onClick={() => onChange('')}
            aria-label={t('ki.clear')}
            title={t('ki.clear')}
          >
            <Icon.X size={12} />
          </button>
        ) : null}
      </div>

      {open
        ? createPortal(
            <div
              ref={popRef}
              className="act-pop is-floating ki-pop"
              style={style}
              role="listbox"
              aria-label={t('ki.listLabel')}
            >
              <div className="act-search ki-search">
                <Icon.Search size={14} />
                <input
                  ref={searchRef}
                  className="act-search-input"
                  value={query}
                  placeholder={t('ki.search')}
                  onChange={(event) => setQuery(event.target.value)}
                />
                {query ? (
                  <button
                    type="button"
                    className="ki-search-clear"
                    onClick={() => setQuery('')}
                    aria-label={t('picker.clear')}
                  >
                    <Icon.X size={12} />
                  </button>
                ) : null}
              </div>

              <button
                type="button"
                role="option"
                aria-selected={!value}
                className={`ki-none${!value ? ' is-active' : ''}`}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose('')}
              >
                <span className="ki-none-mark">{!value ? <Icon.Check size={13} /> : null}</span>
                <span>{t('ki.none')}</span>
              </button>

              <div className="act-list ki-list">
                {groups.map((group) => (
                  <div key={group.option.objectiveZh} className="ki-group">
                    <div className="ki-objective">
                      <span>O</span>
                      {lang === 'zh' ? group.option.objectiveZh : group.option.objective}
                    </div>
                    {group.items.map((option) => (
                      <button
                        type="button"
                        role="option"
                        aria-selected={option.id === value}
                        className={`ki-option${option.id === value ? ' is-active' : ''}`}
                        key={option.id}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => choose(option.id)}
                      >
                        <span className="ki-option-mark">
                          {option.id === value ? <Icon.Check size={13} /> : null}
                        </span>
                        <span className="ki-option-copy">
                          <strong>{lang === 'zh' ? option.titleZh : option.title}</strong>
                          <small>
                            <b>KR</b> {lang === 'zh' ? option.keyResultZh : option.keyResult}
                          </small>
                        </span>
                      </button>
                    ))}
                  </div>
                ))}
                {groups.length === 0 ? (
                  <div className="act-empty">{t('ki.empty', { query })}</div>
                ) : null}
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
