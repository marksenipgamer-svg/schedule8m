import { useState } from 'react';
import { Pencil, RotateCcw, Check, X } from 'lucide-react';
import { DAY_NAMES } from '../data/defaultSchedule';
import {
  formatActiveWindowsText,
  getActiveWindowsForDay,
  resolveLessonForSubgroup,
} from '../lib/scheduleEngine';
import type { BellTime, DayNumber, LessonSlot, SubgroupMode } from '../types/schedule';

interface ScheduleWeekViewProps {
  schedule: Record<DayNumber, LessonSlot[]>;
  bells: BellTime[];
  subgroup: SubgroupMode;
  includeRmgThursday: boolean;
  todayDayOfWeek: number;
  currentLessonIndex: number | null;
  onUpdateSlot: (
    day: DayNumber,
    index: number,
    patch: Partial<Pick<LessonSlot, 'subject' | 'room' | 'teacher'>>,
  ) => void;
  onResetSchedule: () => void;
}

const WEEKDAYS: DayNumber[] = [1, 2, 3, 4, 5];

export function ScheduleWeekView({
  schedule,
  bells,
  subgroup,
  includeRmgThursday,
  todayDayOfWeek,
  currentLessonIndex,
  onUpdateSlot,
  onResetSchedule,
}: ScheduleWeekViewProps) {
  const initialDay: DayNumber =
    todayDayOfWeek >= 1 && todayDayOfWeek <= 5 ? (todayDayOfWeek as DayNumber) : 1;
  const [selectedDay, setSelectedDay] = useState<DayNumber>(initialDay);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [draftSubject, setDraftSubject] = useState('');
  const [draftRoom, setDraftRoom] = useState('');
  const [draftTeacher, setDraftTeacher] = useState('');

  const rawSlots = (schedule[selectedDay] ?? [])
    .filter((slot) => !(selectedDay === 4 && !includeRmgThursday && slot.index === 8))
    .slice()
    .sort((a, b) => {
      const ra = resolveLessonForSubgroup(a, bells, subgroup);
      const rb = resolveLessonForSubgroup(b, bells, subgroup);
      return ra.startMin - rb.startMin;
    });

  const activeText = formatActiveWindowsText(
    getActiveWindowsForDay(selectedDay, includeRmgThursday),
  );

  const startEdit = (slot: LessonSlot) => {
    setEditingIndex(slot.index);
    setDraftSubject(slot.subject);
    setDraftRoom(slot.room);
    setDraftTeacher(slot.teacher);
  };

  const saveEdit = (index: number) => {
    onUpdateSlot(selectedDay, index, {
      subject: draftSubject.trim() || 'Урок',
      room: draftRoom.trim(),
      teacher: draftTeacher.trim(),
    });
    setEditingIndex(null);
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#EDF1F7]">Неделя · 8м</h2>
          <p className="mt-0.5 text-xs text-[#9AA5B8]">
            {DAY_NAMES[selectedDay].full} · уведомления {activeText}
          </p>
        </div>
        <button
          type="button"
          onClick={onResetSchedule}
          className="flex min-h-[40px] items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-white/[0.05] px-3 text-xs font-medium text-[#B8C2D4] hover:bg-white/[0.09] hover:text-white transition-colors"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Сбросить
        </button>
      </div>

      {/* Day switcher */}
      <div className="grid grid-cols-5 gap-1.5 rounded-2xl bg-white/[0.035] p-1">
        {WEEKDAYS.map((day) => {
          const isActive = day === selectedDay;
          const isToday = day === todayDayOfWeek;
          return (
            <button
              key={day}
              type="button"
              onClick={() => {
                setSelectedDay(day);
                setEditingIndex(null);
              }}
              className={`min-h-[44px] whitespace-nowrap shrink-0 rounded-xl text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-[#7AA7FF] text-[#07090F]'
                  : isToday
                    ? 'bg-white/[0.07] text-white'
                    : 'text-[#9AA5B8] hover:text-white'
              }`}
            >
              {DAY_NAMES[day].short}
            </button>
          );
        })}
      </div>

      {/* Lesson rows */}
      <div className="glass-surface overflow-hidden rounded-3xl">
        {rawSlots.map((slot, idx) => {
          const resolved = resolveLessonForSubgroup(slot, bells, subgroup);
          const isCurrent = selectedDay === todayDayOfWeek && currentLessonIndex === slot.index;
          const isEditing = editingIndex === slot.index;

          return (
            <div
              key={slot.index}
              className={`px-4 py-3.5 sm:px-5 ${idx > 0 ? 'border-t border-white/[0.07]' : ''} ${
                isCurrent ? 'bg-[#7AA7FF]/[0.09]' : ''
              }`}
            >
              {isEditing ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <input
                      type="text"
                      value={draftSubject}
                      onChange={(e) => setDraftSubject(e.target.value)}
                      placeholder="Предмет"
                      className="min-h-[44px] rounded-xl border border-white/[0.14] bg-[#0B0F1A] px-3 text-sm text-white placeholder:text-[#717D93] focus:border-[#7AA7FF] focus:outline-none sm:col-span-2"
                    />
                    <input
                      type="text"
                      value={draftRoom}
                      onChange={(e) => setDraftRoom(e.target.value)}
                      placeholder="Кабинет"
                      className="min-h-[44px] rounded-xl border border-white/[0.14] bg-[#0B0F1A] px-3 font-mono text-sm text-white placeholder:text-[#717D93] focus:border-[#7AA7FF] focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={draftTeacher}
                      onChange={(e) => setDraftTeacher(e.target.value)}
                      placeholder="Учитель"
                      className="min-h-[44px] flex-1 rounded-xl border border-white/[0.14] bg-[#0B0F1A] px-3 text-sm text-white placeholder:text-[#717D93] focus:border-[#7AA7FF] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => saveEdit(slot.index)}
                      className="flex min-h-[44px] items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-[#7AA7FF] px-4 text-sm font-medium text-[#07090F]"
                    >
                      <Check className="h-4 w-4" />
                      Сохранить
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingIndex(null)}
                      aria-label="Отменить редактирование"
                      className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-white/[0.06] text-[#B8C2D4] hover:text-white"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3.5">
                    <div className="w-[52px] shrink-0 text-left font-mono text-xs tabular-nums">
                      <div className={isCurrent ? 'text-[#7AA7FF] font-semibold' : 'text-[#EDF1F7]'}>
                        {resolved.start}
                      </div>
                      <div className="text-[#717D93]">{resolved.end}</div>
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2">
                        <span className="truncate text-[15px] font-medium text-[#EDF1F7]">
                          {resolved.subject}
                        </span>
                        {isCurrent && (
                          <span className="shrink-0 text-[11px] font-medium text-[#7AA7FF]">
                            сейчас
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 truncate text-xs text-[#9AA5B8]">
                        {resolved.isExtra ? 'доп. · пуш в 17:30' : `${resolved.index} урок`}
                        {resolved.teacher ? ` · ${resolved.teacher}` : ''}
                        {resolved.subgroupLabel ? ` · ${resolved.subgroupLabel}` : ''}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {resolved.room && (
                      <span className="font-mono text-sm font-semibold tabular-nums text-[#C8D1E0]">
                        {resolved.room}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => startEdit(slot)}
                      aria-label={`Изменить ${resolved.subject}`}
                      className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#7E8AA0] hover:bg-white/[0.06] hover:text-white transition-colors"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
