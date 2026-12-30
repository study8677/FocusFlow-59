import React, { useRef, useState } from 'react';

interface SettingsFormProps {
  initialWork: number;
  initialBreak: number;
  initialSound: boolean;
  initialAutoStartBreak: boolean;
  initialAutoStartWork: boolean;
  onSave: (settings: {
    work: number;
    breakTime: number;
    sound: boolean;
    autoStartBreak: boolean;
    autoStartWork: boolean;
  }) => void;
  onCancel: () => void;
}

const Toggle: React.FC<{ label: string; checked: boolean; onChange: (val: boolean) => void; colorClass: string }> = ({ 
    label, checked, onChange, colorClass 
}) => (
  <div className="flex items-center justify-between py-2">
    <span className="text-sm font-medium text-slate-300">{label}</span>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`${
        checked ? colorClass : 'bg-slate-700'
      } relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none`}
    >
      <span
        aria-hidden="true"
        className={`${
          checked ? 'translate-x-5' : 'translate-x-0'
        } pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out`}
      />
    </button>
  </div>
);

export const SettingsForm: React.FC<SettingsFormProps> = ({
  initialWork,
  initialBreak,
  initialSound,
  initialAutoStartBreak,
  initialAutoStartWork,
  onSave,
  onCancel,
}) => {
  const [workDraft, setWorkDraft] = useState(String(initialWork));
  const [breakDraft, setBreakDraft] = useState(String(initialBreak));
  const [sound, setSound] = useState(initialSound);
  const [autoStartBreak, setAutoStartBreak] = useState(initialAutoStartBreak);
  const [autoStartWork, setAutoStartWork] = useState(initialAutoStartWork);
  const [errors, setErrors] = useState<{ work?: string; break?: string }>({});
  const workInputRef = useRef<HTMLInputElement>(null);
  const breakInputRef = useRef<HTMLInputElement>(null);

  const parseMinutes = (raw: string, min: number, max: number): number | null => {
    const trimmed = raw.trim();
    if (!/^\d+$/.test(trimmed)) return null;
    const value = Number(trimmed);
    if (!Number.isInteger(value) || value < min || value > max) return null;
    return value;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: { work?: string; break?: string } = {};
    const work = parseMinutes(workDraft, 1, 120);
    const breakTime = parseMinutes(breakDraft, 1, 60);
    if (work === null) {
      nextErrors.work = '专注时长需在 1 到 120 分钟之间。';
    }
    if (breakTime === null) {
      nextErrors.break = '休息时长需在 1 到 60 分钟之间。';
    }
    setErrors(nextErrors);
    if (nextErrors.work) {
      workInputRef.current?.focus();
      return;
    }
    if (nextErrors.break) {
      breakInputRef.current?.focus();
      return;
    }
    if (work === null || breakTime === null) return;
    onSave({
        work,
        breakTime,
        sound,
        autoStartBreak,
        autoStartWork
    });
  };

  return (
    <div id="settings-panel" className="w-full h-full flex flex-col p-4 animate-fade-in overflow-y-auto custom-scrollbar">
      <div className="text-center mb-4">
        <h2 id="settings-title" className="text-xl font-bold text-white">偏好设置</h2>
      </div>
      
      <form onSubmit={handleSubmit} aria-labelledby="settings-title" noValidate className="flex-1 flex flex-col gap-5">
        {/* Time Settings */}
        <div className="space-y-4">
          <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">时间 (分钟)</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label htmlFor="work" className="block text-xs text-indigo-300">
                专注时长
              </label>
              <input
                ref={workInputRef}
                type="number"
                id="work"
                min="1"
                max="120"
                value={workDraft}
                aria-invalid={errors.work ? true : undefined}
                aria-describedby={errors.work ? 'work-error' : undefined}
                onChange={(e) => {
                  setWorkDraft(e.target.value);
                  if (errors.work) setErrors((prev) => ({ ...prev, work: undefined }));
                }}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-center font-mono focus:ring-1 focus:ring-indigo-500 focus:outline-none"
              />
              {errors.work && (
                <p id="work-error" role="alert" className="text-xs text-red-400">{errors.work}</p>
              )}
            </div>
            <div className="space-y-2">
              <label htmlFor="break" className="block text-xs text-pink-300">
                休息时长
              </label>
              <input
                ref={breakInputRef}
                type="number"
                id="break"
                min="1"
                max="60"
                value={breakDraft}
                aria-invalid={errors.break ? true : undefined}
                aria-describedby={errors.break ? 'break-error' : undefined}
                onChange={(e) => {
                  setBreakDraft(e.target.value);
                  if (errors.break) setErrors((prev) => ({ ...prev, break: undefined }));
                }}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-center font-mono focus:ring-1 focus:ring-pink-500 focus:outline-none"
              />
              {errors.break && (
                <p id="break-error" role="alert" className="text-xs text-red-400">{errors.break}</p>
              )}
            </div>
          </div>
        </div>

        {/* Toggle Settings */}
        <div className="space-y-1">
          <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">自动化 & 音效</h3>
          
          <Toggle 
            label="播放提示音" 
            checked={sound} 
            onChange={setSound} 
            colorClass="bg-indigo-500" 
          />
          <Toggle 
            label="自动开始休息" 
            checked={autoStartBreak} 
            onChange={setAutoStartBreak} 
            colorClass="bg-pink-500" 
          />
          <Toggle 
            label="自动开始专注" 
            checked={autoStartWork} 
            onChange={setAutoStartWork} 
            colorClass="bg-indigo-500" 
          />
        </div>

        <div className="flex gap-3 pt-2 mt-auto">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 text-sm transition-colors"
          >
            取消
          </button>
          <button
            type="submit"
            className="flex-1 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium shadow-lg shadow-indigo-500/25 transition-transform hover:scale-105"
          >
            保存设置
          </button>
        </div>
      </form>
    </div>
  );
};