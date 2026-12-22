import { useState } from 'react';
import { Bell, CalendarOff, Check, Download, Plus, Trash2, ZoomIn } from 'lucide-react';
import { DAY_NAMES } from '../data/defaultSchedule';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { formatDateKey, formatShortDate, resolveLessonForSubgroup } from '../lib/scheduleEngine';
import { PhotoViewerModal } from './PhotoViewerModal';
import type {
  BellTime,
  DateOverride,
  DayNumber,
  LessonSlot,
  Preferences,
  SubgroupMode,
  VacationRange,
} from '../types/schedule';

interface SettingsViewProps {
  preferences: Preferences;
  schedule: Record<DayNumber, LessonSlot[]>;
  bells: BellTime[];
  vacations: VacationRange[];
  overrides: DateOverride[];
  notificationPermission: NotificationPermission | 'unsupported';
  onUpdatePrefs: (patch: Partial<Preferences>) => void;
  onUpdateSlot: (
    day: DayNumber,
    index: number,
    patch: Partial<Pick<LessonSlot, 'subject' | 'room' | 'teacher'>>,
  ) => void;
  onResetSchedule: () => void;
  onAddVacation: (vacation: Omit<VacationRange, 'id'>) => void;
  onDeleteVacation: (id: string) => void;
  onAddOverride: (override: Omit<DateOverride, 'id'>) => void;
  onDeleteOverride: (id: string) => void;
  onRequestNotifications: () => void;
  onUpdateBell: (index: number, field: 'start' | 'end', value: string) => void;
  onResetBells: () => void;
}

const WEEKDAYS: DayNumber[] = [1, 2, 3, 4, 5];

export function SettingsView({
  preferences,
  schedule,
  bells,
  vacations,
  overrides,
  notificationPermission,
  onUpdatePrefs,
  onUpdateSlot,
  onResetSchedule,
  onAddVacation,
  onDeleteVacation,
  onAddOverride,
  onDeleteOverride,
  onRequestNotifications,
  onUpdateBell,
  onResetBells,
}: SettingsViewProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [photoOpen, setPhotoOpen] = useState(false);

  // Vacation / holiday draft
  const todayStr = formatDateKey(new Date());
  const [vacLabel, setVacLabel] = useState('Каникулы');
  const [vacStart, setVacStart] = useState(todayStr);
  const [vacEnd, setVacEnd] = useState(todayStr);

  // Specific date override draft
  const [ovrDate, setOvrDate] = useState(todayStr);
  const [ovrIndex, setOvrIndex] = useState(1);
  const [ovrCancelled, setOvrCancelled] = useState(false);
  const [ovrSubject, setOvrSubject] = useState('');
  const [ovrRoom, setOvrRoom] = useState('');
  const [ovrTeacher, setOvrTeacher] = useState('');

  // Weekday lesson quick-editor inside settings
  const [editDay, setEditDay] = useState<DayNumber>(1);
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [draftSubject, setDraftSubject] = useState('');
  const [draftRoom, setDraftRoom] = useState('');
  const [draftTeacher, setDraftTeacher] = useState('');

  const handleCreateVacation = () => {
    if (!vacStart || !vacEnd) return;
    const start = vacStart <= vacEnd ? vacStart : vacEnd;
    const end = vacStart <= vacEnd ? vacEnd : vacStart;
    onAddVacation({
      label: vacLabel.trim() || 'Каникулы',
      start,
      end,
    });
  };

  const handleCreateOverride = () => {
    if (!ovrDate) return;
    onAddOverride({
      date: ovrDate,
      lessonIndex: ovrIndex,
      subject: ovrCancelled ? '' : ovrSubject.trim(),
      room: ovrCancelled ? '' : ovrRoom.trim(),
      teacher: ovrCancelled ? '' : ovrTeacher.trim(),
      cancelled: ovrCancelled,
    });
    setOvrSubject('');
    setOvrRoom('');
    setOvrTeacher('');
  };

  const daySlots = (schedule[editDay] ?? [])
    .slice()
    .sort((a, b) => {
      const ra = resolveLessonForSubgroup(a, bells, preferences.subgroup);
      const rb = resolveLessonForSubgroup(b, bells, preferences.subgroup);
      return ra.startMin - rb.startMin;
    });

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-[#EDF1F7]">Настройки</h2>
        <p className="mt-0.5 text-xs text-[#9AA5B8]">
          Каникулы и праздники, замены на день, кабинеты и фото расписания
        </p>
      </div>

      {/* 1. Vacations & Holidays */}
      <div className="glass-surface rounded-3xl p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#EDF1F7]">
          <CalendarOff className="h-4 w-4 text-[#7AA7FF]" />
          Каникулы и праздники
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <label className="space-y-1 text-xs text-[#9AA5B8]">
            <span>С даты</span>
            <input
              type="date"
              value={vacStart}
              onChange={(e) => setVacStart(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-white/[0.12] bg-[#0B0F1A] px-3 text-sm text-white tabular-nums focus:border-[#7AA7FF] focus:outline-none"
            />
          </label>
          <label className="space-y-1 text-xs text-[#9AA5B8]">
            <span>По дату</span>
            <input
              type="date"
              value={vacEnd}
              onChange={(e) => setVacEnd(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-white/[0.12] bg-[#0B0F1A] px-3 text-sm text-white tabular-nums focus:border-[#7AA7FF] focus:outline-none"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={vacLabel}
            onChange={(e) => setVacLabel(e.target.value)}
            placeholder="Каникулы или Праздник"
            className="min-h-[44px] flex-1 min-w-[160px] rounded-xl border border-white/[0.12] bg-[#0B0F1A] px-3 text-sm text-white placeholder:text-[#717D93] focus:border-[#7AA7FF] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleCreateVacation}
            className="flex min-h-[44px] items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-[#7AA7FF] px-4 text-xs font-semibold text-[#07090F]"
          >
            <Plus className="h-4 w-4" />
            Добавить
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {['Каникулы', 'Праздник', 'Выходной'].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setVacLabel(preset)}
              className={`min-h-[34px] rounded-lg px-2.5 text-xs transition-colors ${
                vacLabel === preset
                  ? 'bg-white/[0.14] text-white'
                  : 'bg-white/[0.04] text-[#9AA5B8] hover:text-white'
              }`}
            >
              {preset}
            </button>
          ))}
        </div>

        {vacations.length > 0 && (
          <div className="divide-y divide-white/[0.07] border-t border-white/[0.07] pt-2">
            {vacations.map((v) => (
              <div key={v.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-[#EDF1F7]">{v.label}</div>
                  <div className="font-mono text-xs text-[#9AA5B8] tabular-nums">
                    {formatShortDate(v.start)}
                    {v.start !== v.end ? ` – ${formatShortDate(v.end)}` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteVacation(v.id)}
                  aria-label={`Удалить ${v.label}`}
                  className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-[#9AA5B8] hover:bg-white/[0.08] hover:text-white"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 2. Specific date lesson override */}
      <div className="glass-surface rounded-3xl p-4 sm:p-5 space-y-4">
        <div>
          <div className="text-sm font-semibold text-[#EDF1F7]">Замена на конкретную дату</div>
          <div className="mt-0.5 text-xs text-[#9AA5B8]">
            Действует только в выбранный день, потом вернётся обычное расписание
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <label className="space-y-1 text-xs text-[#9AA5B8]">
            <span>Дата</span>
            <input
              type="date"
              value={ovrDate}
              onChange={(e) => setOvrDate(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-white/[0.12] bg-[#0B0F1A] px-3 text-sm text-white tabular-nums focus:border-[#7AA7FF] focus:outline-none"
            />
          </label>
          <label className="space-y-1 text-xs text-[#9AA5B8]">
            <span>Номер урока</span>
            <select
              value={ovrIndex}
              onChange={(e) => setOvrIndex(Number(e.target.value))}
              className="min-h-[44px] w-full rounded-xl border border-white/[0.12] bg-[#0B0F1A] px-3 text-sm text-white focus:border-[#7AA7FF] focus:outline-none"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <option key={n} value={n}>
                  {n} урок
                </option>
              ))}
              <option value={9}>Доп. матем (17:45)</option>
            </select>
          </label>
        </div>

        <label className="flex min-h-[40px] cursor-pointer items-center gap-2.5 text-xs text-[#C8D1E0]">
          <input
            type="checkbox"
            checked={ovrCancelled}
            onChange={(e) => setOvrCancelled(e.target.checked)}
            className="h-4 w-4 accent-[#7AA7FF]"
          />
          <span>Отменить этот урок в выбранную дату</span>
        </label>

        {!ovrCancelled && (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <input
              type="text"
              value={ovrSubject}
              onChange={(e) => setOvrSubject(e.target.value)}
              placeholder="Новый предмет (необяз.)"
              className="min-h-[44px] rounded-xl border border-white/[0.12] bg-[#0B0F1A] px-3 text-sm text-white placeholder:text-[#717D93] focus:border-[#7AA7FF] focus:outline-none sm:col-span-2"
            />
            <input
              type="text"
              value={ovrRoom}
              onChange={(e) => setOvrRoom(e.target.value)}
              placeholder="Кабинет"
              className="min-h-[44px] rounded-xl border border-white/[0.12] bg-[#0B0F1A] px-3 font-mono text-sm text-white placeholder:text-[#717D93] focus:border-[#7AA7FF] focus:outline-none"
            />
            <input
              type="text"
              value={ovrTeacher}
              onChange={(e) => setOvrTeacher(e.target.value)}
              placeholder="Учитель (необяз.)"
              className="min-h-[44px] rounded-xl border border-white/[0.12] bg-[#0B0F1A] px-3 text-sm text-white placeholder:text-[#717D93] focus:border-[#7AA7FF] focus:outline-none sm:col-span-3"
            />
          </div>
        )}

        <button
          type="button"
          onClick={handleCreateOverride}
          className="flex min-h-[44px] items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-[#7AA7FF] px-4 text-xs font-semibold text-[#07090F]"
        >
          <Plus className="h-4 w-4" />
          Сохранить замену
        </button>

        {overrides.length > 0 && (
          <div className="divide-y divide-white/[0.07] border-t border-white/[0.07] pt-2">
            {overrides.map((o) => (
              <div key={o.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-[#EDF1F7]">
                    {formatShortDate(o.date)} ·{' '}
                    {o.lessonIndex === 9 ? 'Доп. матем' : `${o.lessonIndex} урок`}
                    {o.cancelled ? ' — отменён' : o.subject ? ` — ${o.subject}` : ''}
                  </div>
                  {!o.cancelled && (o.room || o.teacher) && (
                    <div className="text-xs text-[#9AA5B8]">
                      {o.room ? `каб. ${o.room}` : ''}
                      {o.room && o.teacher ? ' · ' : ''}
                      {o.teacher}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteOverride(o.id)}
                  aria-label="Удалить замену"
                  className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-[#9AA5B8] hover:bg-white/[0.08] hover:text-white"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. Edit permanent weekday rooms & lessons */}
      <div className="glass-surface rounded-3xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-[#EDF1F7]">Кабинеты и уроки по дням</div>
            <div className="mt-0.5 text-xs text-[#9AA5B8]">
              Постоянные правки для выбранного дня недели
            </div>
          </div>
          <button
            type="button"
            onClick={onResetSchedule}
            className="min-h-[38px] whitespace-nowrap shrink-0 rounded-xl bg-white/[0.05] px-3 text-xs font-medium text-[#B8C2D4] hover:text-white"
          >
            Сбросить всё
          </button>
        </div>

        <div className="grid grid-cols-5 gap-1 rounded-xl bg-white/[0.04] p-1">
          {WEEKDAYS.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => {
                setEditDay(d);
                setEditingIdx(null);
              }}
              className={`min-h-[40px] rounded-lg text-xs font-medium transition-colors ${
                editDay === d ? 'bg-[#7AA7FF] text-[#07090F]' : 'text-[#9AA5B8] hover:text-white'
              }`}
            >
              {DAY_NAMES[d].short}
            </button>
          ))}
        </div>

        <div className="divide-y divide-white/[0.07]">
          {daySlots.map((slot) => {
            const resolved = resolveLessonForSubgroup(slot, bells, preferences.subgroup);
            const isEditing = editingIdx === slot.index;
            return (
              <div key={slot.index} className="py-2.5">
                {isEditing ? (
                  <div className="space-y-2">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <input
                        type="text"
                        value={draftSubject}
                        onChange={(e) => setDraftSubject(e.target.value)}
                        placeholder="Предмет"
                        className="min-h-[40px] rounded-xl border border-white/[0.14] bg-[#0B0F1A] px-3 text-sm text-white sm:col-span-2"
                      />
                      <input
                        type="text"
                        value={draftRoom}
                        onChange={(e) => setDraftRoom(e.target.value)}
                        placeholder="Каб."
                        className="min-h-[40px] rounded-xl border border-white/[0.14] bg-[#0B0F1A] px-3 font-mono text-sm text-white"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={draftTeacher}
                        onChange={(e) => setDraftTeacher(e.target.value)}
                        placeholder="Учитель"
                        className="min-h-[40px] flex-1 rounded-xl border border-white/[0.14] bg-[#0B0F1A] px-3 text-sm text-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateSlot(editDay, slot.index, {
                            subject: draftSubject.trim() || 'Урок',
                            room: draftRoom.trim(),
                            teacher: draftTeacher.trim(),
                          });
                          setEditingIdx(null);
                        }}
                        className="flex min-h-[40px] items-center gap-1 rounded-xl bg-[#7AA7FF] px-3 text-xs font-semibold text-[#07090F]"
                      >
                        <Check className="h-4 w-4" />
                        ОК
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingIdx(slot.index);
                      setDraftSubject(slot.subject);
                      setDraftRoom(slot.room);
                      setDraftTeacher(slot.teacher);
                    }}
                    className="flex w-full items-center justify-between gap-3 text-left hover:opacity-90"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-xs text-[#7E8AA0] tabular-nums mr-2">
                        {resolved.start}
                      </span>
                      <span className="text-sm text-[#EDF1F7]">{resolved.subject}</span>
                    </div>
                    <span className="font-mono text-xs text-[#7AA7FF] tabular-nums shrink-0">
                      {resolved.room || 'указать'}
                    </span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. General preferences */}
      <div className="glass-surface divide-y divide-white/[0.07] rounded-3xl">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
          <div>
            <div className="text-sm font-medium text-[#EDF1F7]">Подгруппа</div>
            <div className="mt-0.5 text-xs text-[#9AA5B8]">
              Англ. яз. и Информатика (каб. 310 / 416)
            </div>
          </div>
          <div className="flex items-center gap-1 rounded-xl bg-white/[0.045] p-1">
            {(
              [
                ['both', 'Обе'],
                ['1', '1'],
                ['2', '2'],
              ] as [SubgroupMode, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => onUpdatePrefs({ subgroup: id })}
                className={`min-h-[40px] min-w-[52px] whitespace-nowrap shrink-0 rounded-lg px-3 text-xs font-medium transition-colors ${
                  preferences.subgroup === id
                    ? 'bg-[#7AA7FF] text-[#07090F]'
                    : 'text-[#9AA5B8] hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 p-4 sm:p-5">
          <div>
            <div className="text-sm font-medium text-[#EDF1F7]">Четверг: 8-й урок РМГ</div>
            <div className="mt-0.5 text-xs text-[#9AA5B8]">
              15:35–16:20 · каб. 310 · уведомления до 16:20
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={preferences.includeRmgThursday}
            onClick={() => onUpdatePrefs({ includeRmgThursday: !preferences.includeRmgThursday })}
            className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${
              preferences.includeRmgThursday ? 'bg-[#7AA7FF]' : 'bg-white/[0.12]'
            }`}
          >
            <span
              className={`absolute top-1 left-1 h-6 w-6 rounded-full bg-white transition-transform ${
                preferences.includeRmgThursday ? 'translate-x-6' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 p-4 sm:p-5">
          <div>
            <div className="text-sm font-medium text-[#EDF1F7]">Экономия энергии</div>
            <div className="mt-0.5 text-xs text-[#9AA5B8]">
              Отключает размытие стекла — минимум нагрузки и нагрева
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={preferences.ecoMode}
            onClick={() => onUpdatePrefs({ ecoMode: !preferences.ecoMode })}
            className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${
              preferences.ecoMode ? 'bg-[#7AA7FF]' : 'bg-white/[0.12]'
            }`}
          >
            <span
              className={`absolute top-1 left-1 h-6 w-6 rounded-full bg-white transition-transform ${
                preferences.ecoMode ? 'translate-x-6' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="text-sm font-medium text-[#EDF1F7]">Прозрачность стекла</div>
            <span className="font-mono text-xs text-[#9AA5B8] tabular-nums">
              {Math.round(preferences.glassOpacity * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0.03}
            max={0.14}
            step={0.005}
            disabled={preferences.ecoMode}
            value={preferences.glassOpacity}
            onChange={(e) => onUpdatePrefs({ glassOpacity: Number(e.target.value) })}
            className="w-full accent-[#7AA7FF] disabled:opacity-40"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
          <div>
            <div className="text-sm font-medium text-[#EDF1F7]">Уведомления в браузере</div>
            <div className="mt-0.5 text-xs text-[#9AA5B8]">
              {notificationPermission === 'unsupported'
                ? 'Не поддерживается в этом окне'
                : notificationPermission === 'denied'
                  ? 'Заблокированы в настройках браузера'
                  : preferences.notificationsEnabled && notificationPermission === 'granted'
                    ? 'Включены · скрываются на отдыхе, выходных и каникулах'
                    : 'Тихий пуш только во время уроков и доп. матем'}
            </div>
          </div>
          <button
            type="button"
            disabled={notificationPermission === 'unsupported' || notificationPermission === 'denied'}
            onClick={
              preferences.notificationsEnabled && notificationPermission === 'granted'
                ? () => onUpdatePrefs({ notificationsEnabled: false })
                : onRequestNotifications
            }
            className="flex min-h-[44px] items-center gap-2 whitespace-nowrap shrink-0 rounded-xl bg-white/[0.08] px-4 text-xs font-medium text-white hover:bg-white/[0.14] disabled:opacity-40 transition-colors"
          >
            <Bell className="h-4 w-4" />
            {preferences.notificationsEnabled && notificationPermission === 'granted'
              ? 'Выключить'
              : 'Включить'}
          </button>
        </div>

        {!isInstalled && (isInstallable || isIOS) && (
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
            <div>
              <div className="text-sm font-medium text-[#EDF1F7]">Установка на экран</div>
              <div className="mt-0.5 text-xs text-[#9AA5B8]">
                {isIOS
                  ? 'Нажми «Поделиться» → «На экран Домой»'
                  : 'Открывается как отдельное тёмное приложение'}
              </div>
            </div>
            {isInstallable && (
              <button
                type="button"
                onClick={install}
                className="flex min-h-[44px] items-center gap-2 whitespace-nowrap shrink-0 rounded-xl bg-[#7AA7FF] px-4 text-xs font-semibold text-[#07090F]"
              >
                <Download className="h-4 w-4" />
                Установить
              </button>
            )}
          </div>
        )}
      </div>

      {/* 5. Zoomable schedule photo */}
      <div className="glass-surface overflow-hidden rounded-3xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="text-sm font-medium text-[#EDF1F7]">Фото расписания 8м</div>
          <button
            type="button"
            onClick={() => setPhotoOpen(true)}
            className="flex min-h-[36px] items-center gap-1.5 rounded-xl bg-white/[0.06] px-3 text-xs text-[#C8D1E0] hover:bg-white/[0.12]"
          >
            <ZoomIn className="h-3.5 w-3.5" />
            Открыть
          </button>
        </div>
        <button
          type="button"
          onClick={() => setPhotoOpen(true)}
          className="block w-full overflow-hidden rounded-2xl border border-white/[0.1] bg-white focus:outline-none focus:ring-2 focus:ring-[#7AA7FF]"
        >
          <img
            src="/assets/aistudio/IMG_20261222_004137_177_bfefd9bd.jpg"
            alt="Расписание уроков 8м"
            referrerPolicy="no-referrer"
            className="w-full object-contain"
          />
        </button>
      </div>

      {/* 6. Bell times editor */}
      <div className="glass-surface rounded-3xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-sm font-medium text-[#EDF1F7]">Звонки (по умолчанию 45 мин)</div>
            <div className="mt-0.5 text-xs text-[#9AA5B8]">
              Если время окончания отличается от фото, поправь здесь
            </div>
          </div>
          <button
            type="button"
            onClick={onResetBells}
            className="min-h-[38px] whitespace-nowrap shrink-0 rounded-xl bg-white/[0.05] px-3 text-xs font-medium text-[#B8C2D4] hover:text-white"
          >
            Сбросить
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {bells.map((bell) => (
            <div
              key={bell.index}
              className="flex items-center justify-between gap-2 rounded-xl bg-white/[0.03] px-3 py-2"
            >
              <span className="text-xs text-[#9AA5B8] tabular-nums">{bell.index} урок</span>
              <div className="flex items-center gap-1.5">
                <input
                  type="time"
                  value={bell.start}
                  onChange={(e) => onUpdateBell(bell.index, 'start', e.target.value)}
                  className="rounded-lg bg-[#0B0F1A] px-2 py-1 font-mono text-xs text-white tabular-nums border border-white/[0.1]"
                />
                <span className="text-[#717D93]">–</span>
                <input
                  type="time"
                  value={bell.end}
                  onChange={(e) => onUpdateBell(bell.index, 'end', e.target.value)}
                  className="rounded-lg bg-[#0B0F1A] px-2 py-1 font-mono text-xs text-white tabular-nums border border-white/[0.1]"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {photoOpen && (
        <PhotoViewerModal
          src="/assets/aistudio/IMG_20261222_004137_177_bfefd9bd.jpg"
          alt="Расписание уроков 8м"
          onClose={() => setPhotoOpen(false)}
        />
      )}
    </section>
  );
}
