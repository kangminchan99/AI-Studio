import { useEffect, useRef, type ReactNode } from 'react';
import { CalendarDays, ChevronDown, X } from 'lucide-react';
import { periods, type Period } from '@/features/youtube/data';

export function PeriodPicker({
  period,
  onChange,
}: {
  period: Period;
  onChange: (v: Period) => void;
}) {
  return (
    <label className="control period">
      <CalendarDays />
      <select
        aria-label="조회 기간"
        value={period}
        onChange={(e) => onChange(Number(e.target.value) as Period)}
      >
        {periods.map((n) => (
          <option value={n} key={n}>
            최근 {n}일
          </option>
        ))}
      </select>
      <ChevronDown />
    </label>
  );
}

export function Tabs<T extends string>({
  list,
  value,
  change,
  label,
}: {
  list: readonly T[];
  value: T;
  change: (s: T) => void;
  label: string;
}) {
  return (
    <div className="tabs" role="group" aria-label={label}>
      {list.map((item) => (
        <button
          key={item}
          type="button"
          aria-pressed={item === value}
          onClick={() => change(item)}
        >
          {item}
        </button>
      ))}
    </div>
  );
}

export function Dialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="modal-body">
        <div className="between">
          <h2>{title}</h2>
          <button className="icon-btn" aria-label="닫기" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function PageTitle({
  title,
  subtitle,
  help,
  children,
}: {
  title: string;
  subtitle: string;
  help?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="page-title between">
      <div>
        <h2>
          {title}
          {help}
        </h2>
        <p className="sub">{subtitle}</p>
      </div>
      {children}
    </div>
  );
}
