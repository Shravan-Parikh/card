'use client';

import { useRef, useState, type ReactNode } from 'react';
import clsx from 'clsx';
import { ImagePlus, Loader2, Trash2, Upload } from 'lucide-react';
import { api } from '@/lib/api';
import { compressImage } from '@/lib/image';

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-dim">{hint}</span>}
    </label>
  );
}

export function TextInput(
  props: { value: string; onChange: (v: string) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'>,
) {
  const { value, onChange, className, ...rest } = props;
  return <input {...rest} className={clsx('input', className)} value={value} onChange={(e) => onChange(e.target.value)} />;
}

export function TextArea({ value, onChange, rows = 3, placeholder }: { value: string; onChange: (v: string) => void; rows?: number; placeholder?: string }) {
  return <textarea className="input resize-y" rows={rows} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />;
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={clsx('relative h-6 w-11 shrink-0 rounded-full transition', on ? 'bg-fg' : 'bg-fg/20')}
    >
      <span className={clsx('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all', on ? 'left-[22px]' : 'left-0.5')} />
    </button>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-xl border border-fg/15 bg-fg/[0.05] p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={clsx(
            'rounded-lg px-3 py-1.5 text-xs font-medium transition',
            value === o.value ? 'bg-fg text-ground' : 'text-dim hover:text-fg',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Pick a file → shrink it (images) → upload to Firebase Storage via the API. */
export function useUpload() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const upload = async (file: File, kind: string, maxSide = 1600) => {
    setBusy(true);
    setError('');
    try {
      const blob = file.type === 'application/pdf' ? file : await compressImage(file, maxSide);
      const { url } = await api.upload(blob, kind);
      return url;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed');
      return null;
    } finally {
      setBusy(false);
    }
  };
  return { upload, busy, error };
}

export function ImageField({
  value,
  onChange,
  kind,
  shape = 'wide',
  maxSide,
}: {
  value: string;
  onChange: (url: string) => void;
  kind: string;
  shape?: 'wide' | 'round' | 'square';
  maxSide?: number;
}) {
  const input = useRef<HTMLInputElement>(null);
  const { upload, busy, error } = useUpload();

  const pick = async (f?: File) => {
    if (!f) return;
    const url = await upload(f, kind, maxSide);
    if (url) onChange(url);
  };

  const box = {
    wide: 'aspect-[16/7] w-full rounded-xl',
    round: 'h-20 w-20 rounded-full',
    square: 'h-20 w-20 rounded-xl',
  }[shape];

  return (
    <div className="relative flex items-center gap-3">
      <button
        type="button"
        onClick={() => input.current?.click()}
        className={clsx(
          box,
          'group relative grid shrink-0 place-items-center overflow-hidden border border-dashed border-fg/15 bg-fg/[0.05] bg-cover bg-center text-dim transition hover:border-fg/50',
        )}
        style={value ? { backgroundImage: `url(${value})` } : undefined}
      >
        {busy ? (
          <Loader2 className="animate-spin text-fg" size={20} />
        ) : !value ? (
          <ImagePlus size={20} />
        ) : (
          <span className="absolute inset-0 grid place-items-center bg-black/50 opacity-0 transition group-hover:opacity-100">
            <Upload size={18} className="text-white" />
          </span>
        )}
      </button>
      {value && shape !== 'wide' && (
        <button type="button" onClick={() => onChange('')} className="text-xs text-dim hover:text-bad">
          Remove
        </button>
      )}
      {value && shape === 'wide' && (
        <button type="button" onClick={() => onChange('')} className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full bg-panel text-fg hover:text-bad" aria-label="Remove image">
          <Trash2 size={16} />
        </button>
      )}
      {error && <p className="text-xs text-bad">{error}</p>}
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
    </div>
  );
}
