import { Bell, Clock, Moon } from 'lucide-react';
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
  { id: 'mon-lesson', label: 'Пн 08:45', dayOfWeek: 1, time: '08:45' },
  { id: 'wed-room', label: 'Ср 12:35', dayOfWeek: 3, time: '12:35' },
  { id: 'thu-rmg', label: 'Чт 15:45 РМГ', dayOfWeek: 4, time: '15:45' },
  { id: 'fri-rest', label: 'Пт 16:00', dayOfWeek: 5, time: '16:00' },
  { id: 'sat-rest', label: 'Сб 12:00', dayOfWeek: 6, time: '12:00' },
];

interface LiquidGlassWidgetsProps {
  snapshot: EngineSnapshot;
  widgetSize: WidgetSize;
  onWidgetSizeChange: (size: WidgetSize) => void;
  scenarioId: string;
  onScenarioChange: (id: string) => void;
  compact?: boolean;
}

export function LiquidGlassWidgets({
  snapshot,
  widgetSize,
  onWidgetSizeChange,
  scenarioId,
  onScenarioChange,
  compact = false,
}: LiquidGlassWidgetsProps) {
  const activeLesson = snapshot.currentLesson ?? snapshot.nextLesson;
  const isRest = snapshot.mode === 'rest';

  return (
    <div className="space-y-5">
      {/* Header & widget size switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[#EDF1F7]">Виджет и уведомление</h2>
          <p className="mt-0.5 text-xs text-[#9AA5B8]">
            {snapshot.dayShort} · {snapshot.timeText} · окно {snapshot.activeWindowText}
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

      {/* Android home screen widget preview */}
      <div className="rounded-3xl p-4 sm:p-5 bg-gradient-to-br from-[#0F1729] via-[#0B0F1A] to-[#080B12] border border-white/[0.08]">
        <div className="mb-3 flex items-center justify-between text-[11px] text-[#7E8AA0]">
          <span>Рабочий стол · HyperOS</span>
          <span className="font-mono tabular-nums">{snapshot.timeText}</span>
        </div>

        {widgetSize === '2x1' && (
          <div className="glass-surface mx-auto max-w-[210px] rounded-[22px] p-3.5">
            {isRest ? (
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-lg font-semibold leading-tight text-[#EDF1F7]">отдых</div>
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
                  <span className="font-mono text-sm font-semibold text-[#7AA7FF] tabular-nums shrink-0">
                    {activeLesson?.room}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#9AA5B8] tabular-nums">
                  <span>{snapshot.mode === 'lesson' ? 'Сейчас' : 'Далее'}</span>
                  <span>
                    {snapshot.minutesRemaining !== null
                      ? formatRemaining(snapshot.minutesRemaining)
                      : activeLesson?.start}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {widgetSize === '4x1' && (
          <div className="glass-surface rounded-[22px] px-4 py-3.5">
            {isRest ? (
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Moon className="h-5 w-5 text-[#7AA7FF]/80 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#EDF1F7]">отдых</div>
                    <div className="truncate text-xs text-[#9AA5B8]">
                      Обновления на паузе · {snapshot.nextWakeText}
                    </div>
                  </div>
                </div>
                <span className="font-mono text-xs text-[#7E8AA0] tabular-nums shrink-0">8м</span>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[11px] text-[#9AA5B8] tabular-nums">
                    {snapshot.statusText} · до конца{' '}
                    {snapshot.minutesRemaining !== null
                      ? formatRemaining(snapshot.minutesRemaining)
                      : '—'}
                  </div>
                  <div className="mt-0.5 truncate text-base font-semibold text-[#EDF1F7]">
                    {activeLesson?.subject}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono text-lg font-semibold leading-none text-[#7AA7FF] tabular-nums">
                    {activeLesson?.room}
                  </div>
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
              <span>8м · {isRest ? 'пауза' : snapshot.statusText}</span>
              <span className="font-mono tabular-nums">
                {isRest ? snapshot.nextWakeText : `${snapshot.activeWindowText}`}
              </span>
            </div>

            {isRest ? (
              <div className="py-2 flex items-center justify-between gap-3">
                <div>
                  <div className="text-2xl font-semibold tracking-tight text-[#EDF1F7]">отдых</div>
                  <div className="mt-1 text-xs text-[#9AA5B8]">
                    Фоновые обновления остановлены для экономии АКБ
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
                      {activeLesson?.teacher} ·{' '}
                      <span className="font-mono tabular-nums">
                        {activeLesson?.start}–{activeLesson?.end}
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[11px] text-[#9AA5B8]">Кабинет</div>
                    <div className="font-mono text-2xl font-semibold leading-none text-[#7AA7FF] tabular-nums">
                      {activeLesson?.room}
                    </div>
                  </div>
                </div>

                {/* Progress hairline */}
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
                      Далее: {snapshot.nextLesson.subject} · {snapshot.nextLesson.room}
                    </span>
                  ) : snapshot.roomChanged && snapshot.previousRoom && snapshot.nextLesson ? (
                    <span className="text-[#E5B567] tabular-nums">
                      Смена: {snapshot.previousRoom} → {snapshot.nextLesson.room}
                    </span>
                  ) : (
                    <span className="text-[#7E8AA0]">Последний урок</span>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Persistent notification preview */}
      <div className="glass-surface rounded-2xl p-4">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#7AA7FF]/15 text-[#7AA7FF]">
            {isRest ? <Moon className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs text-[#9AA5B8]">
                Постоянное уведомление · 8м
              </span>
              <span className="font-mono text-[11px] text-[#7E8AA0] tabular-nums shrink-0">
                {snapshot.timeText}
              </span>
            </div>
            <div className="mt-1 truncate text-sm font-semibold text-[#EDF1F7]">
              {snapshot.notificationTitle}
            </div>
            <div className="mt-0.5 text-xs text-[#9AA5B8] leading-relaxed">
              {snapshot.notificationBody}
            </div>
          </div>
        </div>
      </div>

      {/* Scenario switcher for instant testing */}
      <div>
        <div className="mb-2 text-xs text-[#9AA5B8]">Проверка времени</div>
        <div className={`flex flex-wrap gap-1.5 ${compact ? '' : ''}`}>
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
