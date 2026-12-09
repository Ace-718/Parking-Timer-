import React, { useRef } from 'react';
import { X } from 'lucide-react';

interface QuickButton {
  label: string;
  onClick: () => void;
}

interface ManualTimeInputProps {
  idPrefix: string;
  label: string;
  hour: string;
  minute: string;
  period: 'AM' | 'PM';
  onChangeHour: (h: string) => void;
  onChangeMinute: (m: string) => void;
  onChangePeriod: (p: 'AM' | 'PM') => void;
  onClear: () => void;
  quickButtons?: QuickButton[];
  placeholderNote?: string;
  badge?: string;
}

export const ManualTimeInput: React.FC<ManualTimeInputProps> = ({
  idPrefix,
  label,
  hour,
  minute,
  period,
  onChangeHour,
  onChangeMinute,
  onChangePeriod,
  onClear,
  quickButtons = [],
  placeholderNote,
  badge,
}) => {
  const hourInputRef = useRef<HTMLInputElement>(null);
  const minuteInputRef = useRef<HTMLInputElement>(null);

  const hasValue = hour !== '' || minute !== '';

  const handleHourChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '');
    if (raw === '') {
      onChangeHour('');
      return;
    }
    const num = parseInt(raw, 10);
    if (num > 12) {
      onChangeHour('12');
      minuteInputRef.current?.focus();
      return;
    }
    onChangeHour(raw);
    if (raw.length >= 2 || num >= 2) {
      setTimeout(() => {
        minuteInputRef.current?.focus();
        minuteInputRef.current?.select();
      }, 10);
    }
  };

  const handleMinuteChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '');
    if (raw === '') {
      onChangeMinute('');
      return;
    }
    const num = parseInt(raw, 10);
    if (num > 59) {
      onChangeMinute('59');
      return;
    }
    onChangeMinute(raw);
  };

  const handleMinuteKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && minute === '') {
      hourInputRef.current?.focus();
    }
  };

  return (
    <div className="rounded-xl bg-black/45 border border-white/10 p-3 sm:p-4 space-y-2.5 backdrop-blur-md">
      {/* Header Label and Badge */}
      <div className="flex items-center justify-between">
        <label
          htmlFor={`${idPrefix}-hour-input`}
          className="text-xs font-bold text-neutral-300 uppercase tracking-wider"
        >
          {label}
        </label>
        {badge ? (
          <span className="text-xs font-semibold text-emerald-400 font-mono">
            {badge}
          </span>
        ) : placeholderNote ? (
          <span className="text-[11px] text-neutral-400">{placeholderNote}</span>
        ) : null}
      </div>

      {/* Inputs row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center justify-between w-full bg-black/55 px-3.5 py-2 rounded-xl border border-white/10 backdrop-blur-sm">
          <div className="flex items-center gap-1.5">
            <input
              ref={hourInputRef}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              id={`${idPrefix}-hour-input`}
              value={hour}
              onChange={handleHourChange}
              placeholder="12"
              maxLength={2}
              className="w-10 text-center text-xl font-mono font-bold text-white bg-transparent focus:outline-none placeholder:text-neutral-600"
              aria-label={`${label} hour`}
            />
            <span className="text-lg font-mono font-bold text-neutral-500 select-none">:</span>
            <input
              ref={minuteInputRef}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              id={`${idPrefix}-minute-input`}
              value={minute}
              onChange={handleMinuteChange}
              onKeyDown={handleMinuteKeyDown}
              placeholder="00"
              maxLength={2}
              className="w-10 text-center text-xl font-mono font-bold text-white bg-transparent focus:outline-none placeholder:text-neutral-600"
              aria-label={`${label} minute`}
            />
          </div>

          <div className="flex items-center gap-2">
            {/* AM / PM Toggle */}
            <div className="flex items-center bg-black/60 rounded-lg p-0.5 border border-white/10">
              <button
                type="button"
                id={`${idPrefix}-am-btn`}
                onClick={() => onChangePeriod('AM')}
                className={`px-2.5 py-1 text-xs font-bold rounded-md transition ${
                  period === 'AM'
                    ? 'bg-amber-400 text-black shadow-sm font-black'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                AM
              </button>
              <button
                type="button"
                id={`${idPrefix}-pm-btn`}
                onClick={() => onChangePeriod('PM')}
                className={`px-2.5 py-1 text-xs font-bold rounded-md transition ${
                  period === 'PM'
                    ? 'bg-amber-400 text-black shadow-sm font-black'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                PM
              </button>
            </div>

            {hasValue && (
              <button
                type="button"
                id={`${idPrefix}-clear-btn`}
                onClick={onClear}
                className="p-1 rounded-md text-neutral-400 hover:text-white hover:bg-white/10 transition"
                title="Clear"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Quick helper buttons (if provided) */}
        {quickButtons.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap justify-end">
            {quickButtons.map((btn, idx) => (
              <button
                key={idx}
                type="button"
                id={`${idPrefix}-quick-${idx}`}
                onClick={btn.onClick}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition active:scale-95"
              >
                {btn.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
