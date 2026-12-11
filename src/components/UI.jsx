import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Upload,
  Loader2,
  Printer,
  Search,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Check,
} from 'lucide-react';
import { resolveMediaUrl, uploadFile } from '../api/client';

export const PAGE_SIZE = 20;

export const PageHeader = ({ title, subtitle, actions }) => (
  <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white px-6 py-4 shadow-xs">
    <div>
      <h1 className="text-xl font-extrabold tracking-tight text-[#0B3B78] sm:text-2xl">{title}</h1>
      {subtitle && <p className="mt-0.5 text-xs font-semibold text-slate-500 sm:text-sm">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
  </div>
);

export const PageLoader = ({ message = 'Loading data...' }) => (
  <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
    <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#0B3B78] border-t-amber-500" />
    <p className="text-sm font-bold text-slate-600">{message}</p>
  </div>
);

export const Card = ({ children, className = '' }) => (
  <div className={`rounded-2xl border border-slate-200/90 bg-white shadow-sm ${className}`}>
    {children}
  </div>
);

export const StatCard = ({ label, value, icon: Icon, color = 'blue', sub }) => {
  const palette = {
    blue: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200/70',
    indigo: 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200/70',
    emerald: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70',
    amber: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200/70',
    rose: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200/70',
    violet: 'bg-violet-50 text-violet-700 ring-1 ring-violet-200/70',
    cyan: 'bg-cyan-50 text-cyan-700 ring-1 ring-cyan-200/70',
  };
  return (
    <Card className="p-5 transition hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{label}</p>
          <p className="mt-2 truncate text-3xl font-extrabold tracking-tight text-slate-900">{value}</p>
          {sub && <p className="mt-1 text-xs font-semibold text-slate-500">{sub}</p>}
        </div>
        {Icon && (
          <div className={`shrink-0 rounded-xl p-3 ${palette[color] || palette.blue}`}>
            <Icon className="h-6 w-6" />
          </div>
        )}
      </div>
    </Card>
  );
};

export const Badge = ({ children, variant = 'default' }) => {
  const styles = {
    default: 'bg-slate-100 text-slate-700',
    success: 'bg-emerald-100 text-emerald-800',
    warning: 'bg-amber-100 text-amber-800',
    danger: 'bg-rose-100 text-rose-800',
    info: 'bg-indigo-100 text-indigo-800',
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${
        styles[variant] || styles.default
      }`}
    >
      {children}
    </span>
  );
};

export const Modal = ({ open, onClose, title, children, maxWidth = 'max-w-2xl' }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className={`w-full ${maxWidth} max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl`}>
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
          <h3 className="text-lg font-extrabold text-slate-900">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
};

export const ImageUploadField = ({ label, value, onChange, folder = 'school-erp' }) => {
  const [uploading, setUploading] = useState(false);

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const data = await uploadFile(file, folder);
      onChange(data.url);
    } catch (err) {
      window.__erpToast?.error(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      {label && <label className="mb-1.5 block text-xs font-bold text-slate-700">{label}</label>}
      <div className="flex items-center gap-3">
        {value ? (
          <img
            src={resolveMediaUrl(value)}
            alt="preview"
            className="h-14 w-14 rounded-xl border border-slate-200 object-cover"
          />
        ) : (
          <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-[11px] font-semibold text-slate-400">
            No Img
          </div>
        )}
        <div className="flex-1 space-y-1.5">
          <div className="flex items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800">
              {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
              {uploading ? 'Uploading...' : 'Upload Photo'}
              <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
            </label>
            {value && (
              <button
                type="button"
                onClick={() => onChange('')}
                className="text-xs font-semibold text-rose-600 hover:underline"
              >
                Remove
              </button>
            )}
          </div>
          <input
            type="text"
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Or paste Cloudinary / image URL"
            className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium focus:border-indigo-600 focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
};

export const PrintButton = ({ label = 'Print / Save PDF' }) => (
  <button
    type="button"
    onClick={() => window.print()}
    className="no-print inline-flex items-center gap-1.5 rounded-lg bg-[#122659] px-4 py-2 text-xs font-bold text-white hover:bg-[#1C387D]"
  >
    <Printer className="h-4 w-4" />
    {label}
  </button>
);

export const Input = ({ label, className = '', ...props }) => (
  <div className={className}>
    {label && <label className="mb-1.5 block text-xs font-bold text-slate-700">{label}</label>}
    <input
      {...props}
      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 focus:outline-none"
    />
  </div>
);

export const SearchInput = ({ value, onChange, placeholder = 'Search...', className = 'w-full sm:w-72' }) => (
  <div className={`relative ${className}`}>
    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-8 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 focus:outline-none"
    />
    {value && (
      <button
        type="button"
        onClick={() => onChange('')}
        title="Clear search"
        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    )}
  </div>
);

/**
 * Extracts flat option descriptors from React <option> children.
 */
function extractOptions(children) {
  const opts = [];
  React.Children.forEach(children, (child) => {
    if (!child) return;
    if (Array.isArray(child)) {
      opts.push(...extractOptions(child));
    } else if (React.isValidElement(child)) {
      if (child.type === 'option') {
        const val = child.props.value !== undefined ? String(child.props.value) : String(child.props.children ?? '');
        const text =
          typeof child.props.children === 'string' || typeof child.props.children === 'number'
            ? String(child.props.children)
            : React.Children.toArray(child.props.children)
                .map((c) => (typeof c === 'string' || typeof c === 'number' ? String(c) : ''))
                .join('');
        opts.push({
          value: val,
          label: text.trim() || val,
          disabled: Boolean(child.props.disabled),
        });
      } else if (child.props && child.props.children) {
        opts.push(...extractOptions(child.props.children));
      }
    }
  });
  return opts;
}

/**
 * Searchable Select Dropdown:
 * Compatible with standard <Select label="..." value={...} onChange={...}>
 * <option value="...">...</option> </Select> calls AND `options={[...]}` prop.
 */
export const Select = ({
  label,
  children,
  options: propOptions,
  value = '',
  onChange,
  required = false,
  disabled = false,
  name,
  placeholder = 'Select an option...',
  searchPlaceholder = 'Type to search...',
  className = '',
  searchable = true,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef(null);
  const searchRef = useRef(null);

  const options = useMemo(() => {
    if (Array.isArray(propOptions)) return propOptions;
    return extractOptions(children);
  }, [propOptions, children]);

  const selectedOption = options.find((o) => String(o.value) === String(value ?? ''));

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, query]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (open && searchable) {
      setTimeout(() => searchRef.current?.focus(), 20);
    } else if (!open) {
      setQuery('');
    }
  }, [open, searchable]);

  const choose = (opt) => {
    if (opt.disabled) return;
    setOpen(false);
    setQuery('');
    if (onChange) {
      onChange({ target: { value: opt.value, name } });
    }
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {label && <label className="mb-1.5 block text-xs font-bold text-slate-700">{label}</label>}
      {required && (
        <input
          type="text"
          required
          value={value ?? ''}
          onChange={() => {}}
          tabIndex={-1}
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 h-1 w-full opacity-0"
        />
      )}
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((v) => !v)}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border bg-white px-3.5 py-2.5 text-left text-sm font-medium transition focus:outline-none ${
          open
            ? 'border-indigo-600 ring-2 ring-indigo-100'
            : 'border-slate-300 hover:border-slate-400'
        } ${disabled ? 'cursor-not-allowed bg-slate-100 text-slate-400' : 'text-slate-900'}`}
      >
        <span className={`truncate ${!selectedOption ? 'text-slate-400' : 'text-slate-900'}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-slate-400 transition ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute left-0 z-50 mt-1.5 w-full min-w-[220px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          {searchable && (
            <div className="border-b border-slate-100 bg-slate-50 p-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  ref={searchRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-7 text-xs font-medium text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>
          )}
          <div className="max-h-60 overflow-y-auto py-1">
            {filteredOptions.length === 0 ? (
              <div className="px-3 py-3 text-center text-xs font-medium text-slate-400">
                No matching options
              </div>
            ) : (
              filteredOptions.map((opt, idx) => {
                const isSelected = String(opt.value) === String(value ?? '');
                return (
                  <button
                    key={`${opt.value}-${idx}`}
                    type="button"
                    disabled={opt.disabled}
                    onClick={() => choose(opt)}
                    className={`flex w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-sm transition ${
                      opt.disabled
                        ? 'cursor-not-allowed text-slate-300'
                        : isSelected
                        ? 'bg-indigo-50 font-bold text-indigo-800'
                        : 'font-medium text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isSelected && <Check className="h-4 w-4 shrink-0 text-indigo-600" />}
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

/**
 * Pagination Hook (default 20 items per page)
 */
export function usePagination(items = [], pageSize = PAGE_SIZE) {
  const [page, setPage] = useState(1);
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  useEffect(() => {
    if (page > totalPages) {
      setPage(1);
    }
  }, [totalPages, page]);

  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  const paginatedItems = useMemo(
    () => items.slice(startIndex, endIndex),
    [items, startIndex, endIndex]
  );

  return {
    page: safePage,
    setPage,
    totalPages,
    totalItems,
    startIndex,
    endIndex,
    paginatedItems,
  };
}

/**
 * Pagination Bar Component
 */
export const Pagination = ({ page, totalPages, totalItems, pageSize = PAGE_SIZE, onPageChange }) => {
  if (totalItems === 0) return null;

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalItems);

  // Build compact page number list
  const pages = [];
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || (i >= page - 1 && i <= page + 1)) {
      pages.push(i);
    } else if (pages[pages.length - 1] !== '...') {
      pages.push('...');
    }
  }

  return (
    <div className="no-print mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 text-xs font-semibold text-slate-600">
      <div>
        Showing <span className="font-bold text-slate-900">{start}</span>–
        <span className="font-bold text-slate-900">{end}</span> of{' '}
        <span className="font-bold text-slate-900">{totalItems}</span> records
      </div>

      {totalPages > 1 && (
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Prev
          </button>

          {pages.map((p, idx) =>
            p === '...' ? (
              <span key={`dots-${idx}`} className="px-2 text-slate-400">
                ...
              </span>
            ) : (
              <button
                key={p}
                type="button"
                onClick={() => onPageChange(p)}
                className={`min-w-[32px] rounded-lg px-2.5 py-1.5 font-bold transition ${
                  p === page
                    ? 'bg-[#122659] text-white shadow-xs'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {p}
              </button>
            )
          )}

          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
