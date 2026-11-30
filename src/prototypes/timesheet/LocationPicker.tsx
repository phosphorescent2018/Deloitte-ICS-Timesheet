import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from './i18n';
import { locationLabel, type LocationOption } from './lib/catalog';
import { Icon } from './ui';

interface Props {
  value: string;
  options: LocationOption[];
  disabled?: boolean;
  onChange: (value: string) => void;
}

function popoverStyle(trigger: HTMLButtonElement): CSSProperties {
  const rect = trigger.getBoundingClientRect();
  const scale =
    trigger.offsetWidth > 0
      ? Math.min(4, Math.max(0.25, rect.width / trigger.offsetWidth))
      : 1;
  const width = Math.min(304, window.innerWidth - 24);
  const visualWidth = width * scale;
  return {
    position: 'fixed',
    left:
      Math.min(Math.max(12, rect.left), Math.max(12, window.innerWidth - visualWidth - 12)) /
      scale,
    top: (rect.bottom + 6) / scale,
    width,
    maxHeight: 280,
  };
}

export default function LocationPicker({ value, options, disabled = false, onChange }: Props) {
  const { lang, t } = useI18n();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [style, setStyle] = useState<CSSProperties>({});

  const reposition = () => {
    if (triggerRef.current) setStyle(popoverStyle(triggerRef.current));
  };

  useEffect(() => {
    if (!open) return;
    reposition();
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
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onViewport);
      window.removeEventListener('scroll', onViewport, true);
    };
    // Positioning is derived from the trigger element.
  }, [open]);

  return (
    <div className="location-picker">
      <button
        ref={triggerRef}
        type="button"
        className={`location-picker-trigger${open ? ' is-open' : ''}`}
        aria-label={t('field.workLocation')}
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((current) => !current)}
      >
        <span className={value ? undefined : 'location-picker-placeholder'}>
          {value ? locationLabel(value, lang, options) : t('field.locationPlaceholder')}
        </span>
        <Icon.ChevronDown size={13} />
      </button>

      {open
        ? createPortal(
            <div ref={popRef} className="location-pop" style={style} role="listbox" aria-label="工作地点选项">
              {options.map((option) => {
                const selected = option.value === value;
                const primary = lang === 'zh' ? option.labelZh : option.label.split(' ')[0];
                const secondary =
                  lang === 'zh' ? option.label.split(' ').slice(0, -1).join(' ') : option.labelZh;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    className={`location-option${selected ? ' is-selected' : ''}`}
                    onClick={() => {
                      onChange(option.value);
                      setOpen(false);
                    }}
                  >
                    <span className="location-option-copy">
                      <span className="location-option-primary">{primary}</span>
                      {secondary ? <span className="location-option-secondary">{secondary}</span> : null}
                    </span>
                    {selected ? (
                      <span className="location-option-check">
                        <Icon.Check size={13} />
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
