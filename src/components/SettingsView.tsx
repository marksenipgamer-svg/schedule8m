import { Download, Bell, ShieldCheck } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { BellTime, Preferences, SubgroupMode } from '../types/schedule';

interface SettingsViewProps {
  preferences: Preferences;
  bells: BellTime[];
  notificationPermission: NotificationPermission | 'unsupported';
  onUpdatePrefs: (patch: Partial<Preferences>) => void;
  onRequestNotifications: () => void;
  onUpdateBell: (index: number, field: 'start' | 'end', value: string) => void;
  onResetBells: () => void;
}

export function SettingsView({
  preferences,
  bells,
  notificationPermission,
  onUpdatePrefs,
  onRequestNotifications,
  onUpdateBell,
  onResetBells,
}: SettingsViewProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-[#EDF1F7]">Настройки</h2>
        <p className="mt-0.5 text-xs text-[#9AA5B8]">
          Подгруппа, прозрачность стекла, уведомления и экономия АКБ
        </p>
      </div>

      {/* Main settings panel */}
      <div className="glass-surface divide-y divide-white/[0.07] rounded-3xl">
        {/* Subgroup */}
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

        {/* Thursday РМГ */}
        <div className="flex items-center justify-between gap-4 p-4 sm:p-5">
          <div>
            <div className="text-sm font-medium text-[#EDF1F7]">Четверг: 8-й урок РМГ</div>
            <div className="mt-0.5 text-xs text-[#9AA5B8]">
              15:35–16:20 · каб. 310 · обновлять до 16:20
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

        {/* Eco mode */}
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

        {/* Glass transparency */}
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

        {/* Browser push notifications */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
          <div>
            <div className="text-sm font-medium text-[#EDF1F7]">Уведомления в браузере</div>
            <div className="mt-0.5 text-xs text-[#9AA5B8]">
              {notificationPermission === 'unsupported'
                ? 'Не поддерживается в этом окне (работает в Android-сборке)'
                : notificationPermission === 'denied'
                  ? 'Заблокированы в настройках браузера'
                  : preferences.notificationsEnabled && notificationPermission === 'granted'
                    ? 'Включены · 1 обновление в минуту без звука'
                    : 'Один тихий пуш, перезаписывается раз в минуту'}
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

        {/* PWA Install button */}
        {!isInstalled && (isInstallable || isIOS) && (
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
            <div>
              <div className="text-sm font-medium text-[#EDF1F7]">Установка на экран</div>
              <div className="mt-0.5 text-xs text-[#9AA5B8]">
                {isIOS
                  ? 'Нажми «Поделиться» → «На экран Домой»'
                  : 'Открывается как отдельное тёмное приложение без рамок'}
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

      {/* HyperOS 4 China ROM guide */}
      <div className="glass-surface rounded-3xl p-4 sm:p-5 space-y-2.5">
        <div className="flex items-center gap-2.5 text-sm font-medium text-[#EDF1F7]">
          <ShieldCheck className="h-4 w-4 text-[#7AA7FF] shrink-0" />
          Настройка для Xiaomi HyperOS 4.0.4 (REDMI Turbo 4 Pro)
        </div>
        <p className="text-xs leading-relaxed text-[#9AA5B8]">
          Китайская прошивка HyperOS агрессивно усыпляет фоновые задачи. Чтобы APK стабильно
          обновлял виджет и пуш раз в минуту без нагрева, после установки включи для приложения:
        </p>
        <ul className="space-y-1.5 text-xs text-[#C8D1E0] list-disc pl-4">
          <li>Автозапуск (Autostart) в Безопасности HyperOS.</li>
          <li>Контроль активности → «Нет ограничений» (No restrictions).</li>
          <li>Разрешение «Будильники и напоминания» для точного тика раз в минуту.</li>
          <li>Вне окна 08:00–15:30 (Чт до 16:20) и в Сб–Вс будильник сам полностью выключается.</li>
        </ul>
      </div>

      {/* Compact Bell Times Editor */}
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
    </section>
  );
}
