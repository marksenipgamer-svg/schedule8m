import { Bell, BellOff, Clock, Moon } from 'lucide-react';
import { formatRemaining } from '../lib/scheduleEngine';
import type { EngineSnapshot, WidgetSize } from '../types/schedule';

export interface TimeScenario {
  id: string;
  label: string;
  dayOfWeek?: number;
  time?: string;
}

export const TIME_SCENARIOS: TimeScenario[] = [
  { id: 'live', label: 'Сейчас' },
  { id: 'mon-gap', label: 'Пн 16:30', dayOfWeek: 1, time: '16:30' },
  { id: 'mon-push', label: 'Пн 17:30', dayOfWeek: 1, time: '17:30' },
  { id: 'mon-extra', label: 'Пн 18:10', dayOfWeek: 1, time: '18:10' },
  { id: 'wed-room', label: 'Ср 12:35', dayOfWeek: 3, time: '12:35' },
  { id: 'wed-extra', label: 'Ср 17:50', dayOfWeek: 3, time: '17:50' },
  { id: 'thu-rmg', label: 'Чт 15:45', dayOfWeek: 4, time: '15:45' },
  { id: 'sat-off', label: 'Сб 12:00', dayOfWeek: 6, time: '12:00' },
];

interface LiquidGlassWidgetsProps {
  snapshot: EngineSnapshot;
  widgetSize: WidgetSize;
  onWidgetSizeChange: (size: WidgetSize) => void;
  scenarioId: string;
  onScenarioChange: (id: string) => void;
}

export function LiquidGlassWidgets({
  snapshot,
  widgetSize,
  onWidgetSizeChange,
  scenarioId,
  onScenarioChange,
}: LiquidGlassWidgetsProps) {
  const activeLesson = snapshot.currentLesson ?? snapshot.nextLesson;
  const isPaused =
    snapshot.mode === 'rest' || snapshot.mode === 'weekend' || snapshot.mode === 'holiday';
  const pauseLabel = snapshot.pauseLabel || 'отдых';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[#EDF1F7]">Виджет и уведомление</h2>
          <p className="mt-0.5 text-xs text-[#9AA5B8]">
            {snapshot.dayShort} · {snapshot.timeText} · {snapshot.activeWindowText}
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-white/[0.04] p-1">
          {(['2x1', '4x1', '4x2'] as WidgetSize[]).map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => onWidgetSizeChange(size)}
              className={`min-h-[36px] min-w-[44px] whitespace-nowrap shrink-0 rounded-lg px-2.5 text-xs font-medium tabular-nums transition-colors ${
                widgetSize === size
                  ? 'bg-white/[0.14] text-white'
                  : 'text-[#9AA5B8] hover:text-white'
              }`}
            >
              {size.replace('x', '×')}
            </button>
          ))}
        </div>
      </div>

      {/* Home screen widget preview */}
      <div className="rounded-3xl p-4 sm:p-5 bg-gradient-to-br from-[#0F1729] via-[#0B0F1A] to-[#080B12] border border-white/[0.08]">
        <div className="mb-3 flex items-center justify-between text-[11px] text-[#7E8AA0]">
          <span>Рабочий стол · HyperOS</span>
          <span className="font-mono tabular-nums">{snapshot.timeText}</span>
        </div>

        {widgetSize === '2x1' && (
          <div className="glass-surface mx-auto max-w-[220px] rounded-[22px] p-3.5">
            {isPaused ? (
              <div className="flex items-center justify-between">
                <div className="min-w-0">
                  <div className="truncate text-lg font-semibold leading-tight text-[#EDF1F7]">
                    {pauseLabel}
                  </div>
                  <div className="mt-1 text-[11px] text-[#9AA5B8]">{snapshot.nextWakeText}</div>
                </div>
                <Moon className="h-5 w-5 text-[#7AA7FF]/80 shrink-0" />
              </div>
            ) : (
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-sm font-semibold text-[#EDF1F7]">
                    {activeLesson?.subject}
                  </span>
                  {activeLesson?.room && (
                    <span className="font-mono text-sm font-semibold text-[#7AA7FF] tabular-nums shrink-0">
                      {activeLesson.room}
                    </span>
                  )}
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#9AA5B8] tabular-nums">
                  <span>
                    {snapshot.minutesRemaining !== null
                      ? formatRemaining(snapshot.minutesRemaining)
                      : activeLesson?.start}
                  </span>
                  <span className="truncate ml-2">{snapshot.dayLeftText}</span>
                </div>
              </div>
            )}
          </div>
        )}

        {widgetSize === '4x1' && (
          <div className="glass-surface rounded-[22px] px-4 py-3.5">
            {isPaused ? (
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Moon className="h-5 w-5 text-[#7AA7FF]/80 shrink-0" />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-[#EDF1F7]">{pauseLabel}</div>
                    <div className="truncate text-xs text-[#9AA5B8]">
                      Уведомления нет · {snapshot.nextWakeText}
                    </div>
                  </div>
                </div>
                <span className="font-mono text-xs text-[#7E8AA0] tabular-nums shrink-0">8м</span>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="truncate text-[11px] text-[#9AA5B8] tabular-nums">
                    {snapshot.statusText}
                    {snapshot.dayLeftText ? ` · ${snapshot.dayLeftText}` : ''}
                  </div>
                  <div className="mt-0.5 truncate text-base font-semibold text-[#EDF1F7]">
                    {activeLesson?.subject}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  {activeLesson?.room ? (
                    <div className="font-mono text-lg font-semibold leading-none text-[#7AA7FF] tabular-nums">
                      {activeLesson.room}
                    </div>
                  ) : null}
                  <div className="mt-1 font-mono text-[11px] text-[#9AA5B8] tabular-nums">
                    {activeLesson?.start}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {widgetSize === '4x2' && (
          <div className="glass-surface rounded-[26px] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs text-[#9AA5B8]">
              <span>8м · {isPaused ? pauseLabel : snapshot.statusText}</span>
              <span className="font-mono tabular-nums">
                {isPaused ? snapshot.nextWakeText : snapshot.dayLeftText || snapshot.activeWindowText}
              </span>
            </div>

            {isPaused ? (
              <div className="py-2 flex items-center justify-between gap-3">
                <div>
                  <div className="text-2xl font-semibold tracking-tight text-[#EDF1F7]">
                    {pauseLabel}
                  </div>
                  <div className="mt-1 text-xs text-[#9AA5B8]">
                    Уведомления нет · старт {snapshot.nextWakeText}
                  </div>
                </div>
                <Moon className="h-7 w-7 text-[#7AA7FF]/75 shrink-0" />
              </div>
            ) : (
              <>
                <div className="flex items-end justify-between gap-4">
                  <div className="min-w-0">
                    <div className="truncate text-xl font-semibold tracking-tight text-[#EDF1F7]">
                      {activeLesson?.subject}
                    </div>
                    <div className="mt-0.5 truncate text-xs text-[#9AA5B8]">
                      {activeLesson?.teacher ? `${activeLesson.teacher} · ` : ''}
                      <span className="font-mono tabular-nums">
                        {activeLesson?.start}–{activeLesson?.end}
                      </span>
                    </div>
                  </div>
                  {activeLesson?.room && (
                    <div className="text-right shrink-0">
                      <div className="text-[11px] text-[#9AA5B8]">Кабинет</div>
                      <div className="font-mono text-2xl font-semibold leading-none text-[#7AA7FF] tabular-nums">
                        {activeLesson.room}
                      </div>
                    </div>
                  )}
                </div>

                <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.08]">
                  <div
                    className="h-full rounded-full bg-[#7AA7FF] transition-transform duration-300 origin-left"
                    style={{ transform: `scaleX(${Math.max(0.03, snapshot.progress)})` }}
                  />
                </div>

                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#9AA5B8] tabular-nums flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 shrink-0" />
                    {snapshot.minutesRemaining !== null
                      ? `Осталось ${formatRemaining(snapshot.minutesRemaining)}`
                      : 'По расписанию'}
                  </span>
                  {snapshot.mode === 'lesson' && snapshot.nextLesson ? (
                    <span className="truncate text-[#C8D1E0] tabular-nums">
                      Далее: {snapshot.nextLesson.subject}
                      {snapshot.nextLesson.room ? ` · ${snapshot.nextLesson.room}` : ''}
                    </span>
                  ) : (
                    <span className="text-[#7E8AA0]">
                      {activeLesson?.isExtra ? 'Доп. занятие' : snapshot.dayLeftText || 'Последний урок'}
                    </span>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Transparent liquid-glass notification preview */}
      <div className="rounded-2xl p-3 bg-gradient-to-br from-[#121A2C]/60 to-[#090D16]/70 border border-white/[0.07]">
        {snapshot.hasNotification ? (
          <div className="glass-surface rounded-[20px] p-3.5 flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.08] text-[#7AA7FF]">
              <Bell className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[11px] text-[#9AA5B8]">Жидкое стекло · 8м</span>
                <span className="font-mono text-[11px] text-[#7E8AA0] tabular-nums shrink-0">
                  {snapshot.timeText}
                </span>
              </div>
              <div className="mt-0.5 truncate text-sm font-semibold text-[#EDF1F7]">
                {snapshot.notificationTitle}
              </div>
              <div className="mt-0.5 text-xs text-[#9AA5B8] leading-relaxed">
                {snapshot.notificationBody}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3 px-1 py-1 text-[#9AA5B8]">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] text-[#7E8AA0]">
              <BellOff className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium text-[#C8D1E0]">Уведомления нет</div>
              <div className="mt-0.5 text-xs text-[#7E8AA0]">
                На виджете «{pauseLabel}» · следующее: {snapshot.nextWakeText}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Scenario switcher */}
      <div>
        <div className="mb-2 text-xs text-[#9AA5B8]">Проверка времени</div>
        <div className="flex flex-wrap gap-1.5">
          {TIME_SCENARIOS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onScenarioChange(item.id)}
              className={`min-h-[38px] whitespace-nowrap shrink-0 rounded-xl px-3 text-xs font-medium tabular-nums transition-colors ${
                scenarioId === item.id
                  ? 'bg-[#7AA7FF] text-[#07090F]'
                  : 'bg-white/[0.05] text-[#B8C2D4] hover:bg-white/[0.09] hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
