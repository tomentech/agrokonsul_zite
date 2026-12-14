import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Leaf, MoreVertical, Search } from 'lucide-react';
import { formatNumber, parseFormattedNumber } from '../../utils/formatters';

/**
 * Click-outside hook for all popups, dropdowns, and drawers.
 * No close/tutup buttons anywhere per user specification.
 */
export function useClickOutside(
  ref: React.RefObject<HTMLElement | null>,
  isOpen: boolean,
  onClose: () => void
) {
  useEffect(() => {
    if (!isOpen) return;
    const handlePointer = (e: MouseEvent | TouchEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', handlePointer);
    document.addEventListener('touchstart', handlePointer);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      document.removeEventListener('touchstart', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [ref, isOpen, onClose]);
}

interface ModalPopupProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export const ModalPopup: React.FC<ModalPopupProps> = ({
  isOpen,
  onClose,
  title,
  children,
  maxWidthClass = 'max-w-lg',
}) => {
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px] p-0 sm:p-4"
      onMouseDown={(e) => {
        if (cardRef.current && !cardRef.current.contains(e.target as Node)) {
          onClose();
        }
      }}
    >
      <div
        ref={cardRef}
        className={`w-full ${maxWidthClass} max-h-[88vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white border border-[#DCE6DF] shadow-xl p-5 sm:p-6`}
      >
        <div className="w-10 h-1 rounded-full bg-[#DCE6DF] mx-auto mb-4 sm:hidden" />
        {title && (
          <h3 className="font-display text-lg font-bold text-[#0F2418] mb-4">
            {title}
          </h3>
        )}
        {children}
      </div>
    </div>
  );
};

export interface FilterOption {
  value: string;
  label: string;
}

interface SearchableFilterDropdownProps {
  options: FilterOption[];
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  className?: string;
}

/**
 * Single-row searchable filter dropdown (click-outside to close, no close button).
 */
export const SearchableFilterDropdown: React.FC<SearchableFilterDropdownProps> = ({
  options,
  value,
  onChange,
  placeholder = 'Filter',
  searchPlaceholder = 'Cari...',
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);

  useClickOutside(wrapperRef, open, () => setOpen(false));

  const selected = options.find((o) => o.value === value);
  const filtered = options.filter((o) =>
    o.label.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <div ref={wrapperRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => {
          setOpen((prev) => !prev);
          setQuery('');
        }}
        className="w-full min-h-[44px] h-11 px-3.5 rounded-xl border border-[#DCE6DF] bg-white hover:border-[#15803D]/50 text-sm font-medium text-[#0F2418] flex items-center justify-between gap-2 transition-colors whitespace-nowrap"
      >
        <span className="truncate">{selected ? selected.label : placeholder}</span>
        <ChevronDown className={`w-4 h-4 text-[#4A6355] shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute left-0 right-0 mt-1.5 z-40 rounded-xl bg-white border border-[#DCE6DF] shadow-lg overflow-hidden min-w-[210px]">
          <div className="p-2 border-b border-[#EBF2ED] bg-[#F7FAF8]">
            <div className="flex items-center gap-2 px-2.5 h-9 rounded-lg bg-white border border-[#DCE6DF]">
              <Search className="w-3.5 h-3.5 text-[#5D7567] shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                autoFocus
                className="w-full text-xs bg-transparent text-[#0F2418] placeholder-[#7B9284] focus:outline-none"
              />
            </div>
          </div>
          <div className="max-h-56 overflow-y-auto py-1">
            {filtered.length === 0 ? (
              <div className="px-3.5 py-2.5 text-xs text-[#6B8274]">-</div>
            ) : (
              filtered.map((opt) => {
                const active = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={`w-full min-h-[40px] px-3.5 py-2 text-left text-sm flex items-center justify-between gap-2 transition-colors ${
                      active
                        ? 'bg-[#EAF5EE] text-[#15803D] font-semibold'
                        : 'text-[#0F2418] hover:bg-[#F7FAF8]'
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {active && <Check className="w-4 h-4 shrink-0 text-[#15803D]" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export interface CardActionItem {
  label: string;
  onClick: () => void;
  danger?: boolean;
}

export const CardMenuDropdown: React.FC<{ actions: CardActionItem[] }> = ({ actions }) => {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useClickOutside(menuRef, open, () => setOpen(false));

  return (
    <div ref={menuRef} className="relative shrink-0">
      <button
        type="button"
        aria-label="Menu"
        onClick={() => setOpen((p) => !p)}
        className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#4A6355] hover:bg-[#F0F5F1] hover:text-[#0F2418] transition-colors"
      >
        <MoreVertical className="w-5 h-5" />
      </button>

      {open && (
        <div className="absolute right-0 mt-1 w-40 z-30 rounded-xl bg-white border border-[#DCE6DF] shadow-lg py-1">
          {actions.map((act, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setOpen(false);
                act.onClick();
              }}
              className={`w-full min-h-[42px] px-3.5 py-2 text-left text-sm font-medium transition-colors ${
                act.danger
                  ? 'text-[#DC2626] hover:bg-red-50'
                  : 'text-[#0F2418] hover:bg-[#F7FAF8]'
              }`}
            >
              {act.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

interface FormattedNumberInputProps {
  value: number;
  onChangeValue: (val: number) => void;
  placeholder?: string;
  className?: string;
  prefix?: string;
  disabled?: boolean;
}

/**
 * Enforces #.### thousands separator live while typing.
 */
export const FormattedNumberInput: React.FC<FormattedNumberInputProps> = ({
  value,
  onChangeValue,
  placeholder = '0',
  className = '',
  prefix,
  disabled = false,
}) => {
  const displayValue = value === 0 ? '' : formatNumber(value);

  return (
    <div className={`relative flex items-center ${className}`}>
      {prefix && (
        <span className="absolute left-3.5 text-sm font-medium text-[#5D7567] pointer-events-none">
          {prefix}
        </span>
      )}
      <input
        type="text"
        inputMode="numeric"
        disabled={disabled}
        value={displayValue}
        placeholder={placeholder}
        onChange={(e) => {
          const parsed = parseFormattedNumber(e.target.value);
          onChangeValue(parsed);
        }}
        className={`w-full min-h-[44px] h-11 rounded-xl border border-[#DCE6DF] bg-white px-3.5 text-sm font-mono-num text-[#0F2418] placeholder-[#8CA396] focus:outline-none focus:border-[#15803D] disabled:bg-[#F0F5F1] ${
          prefix ? 'pl-10' : ''
        }`}
      />
    </div>
  );
};

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = '',
  fallbackLabel,
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EAF5EE] text-[#15803D] ${className}`}
      >
        <Leaf className="w-6 h-6 opacity-80" />
        {fallbackLabel && (
          <span className="text-[11px] font-medium mt-1 px-2 text-center truncate max-w-full">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
