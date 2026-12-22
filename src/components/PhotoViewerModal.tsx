import { useEffect, useRef, useState } from 'react';
import { Minus, Plus, RotateCcw, X } from 'lucide-react';

interface PhotoViewerModalProps {
  src: string;
  alt: string;
  onClose: () => void;
}

export function PhotoViewerModal({ src, alt, onClose }: PhotoViewerModalProps) {
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ active: boolean; x: number; y: number; ox: number; oy: number }>({
    active: false,
    x: 0,
    y: 0,
    ox: 0,
    oy: 0,
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const setZoom = (next: number) => {
    const clamped = Math.max(1, Math.min(4, Number(next.toFixed(2))));
    setScale(clamped);
    if (clamped === 1) setOffset({ x: 0, y: 0 });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (scale <= 1) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      x: e.clientX,
      y: e.clientY,
      ox: offset.x,
      oy: offset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || scale <= 1) return;
    setOffset({
      x: dragRef.current.ox + (e.clientX - dragRef.current.x),
      y: dragRef.current.oy + (e.clientY - dragRef.current.y),
    });
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-black/92 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={alt}
    >
      {/* Top toolbar */}
      <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] px-4 py-3">
        <span className="text-sm font-medium text-[#EDF1F7]">Фото расписания 8м</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom(scale - 0.5)}
            aria-label="Уменьшить"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl bg-white/[0.08] text-white hover:bg-white/[0.14]"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="w-[46px] text-center font-mono text-xs text-[#C8D1E0] tabular-nums">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom(scale + 0.5)}
            aria-label="Увеличить"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl bg-white/[0.08] text-white hover:bg-white/[0.14]"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            aria-label="Сбросить масштаб"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl bg-white/[0.08] text-white hover:bg-white/[0.14]"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="ml-1 flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl bg-white/[0.12] text-white hover:bg-white/[0.2]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Zoomable viewport */}
      <div
        className={`flex flex-1 items-center justify-center overflow-hidden p-4 select-none ${
          scale > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in'
        }`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={() => setZoom(scale > 1 ? 1 : 2)}
        onWheel={(e) => {
          e.preventDefault();
          setZoom(scale + (e.deltaY < 0 ? 0.25 : -0.25));
        }}
      >
        <img
          src={src}
          alt={alt}
          draggable={false}
          referrerPolicy="no-referrer"
          className="max-h-full max-w-full rounded-xl bg-white object-contain transition-transform duration-150"
          style={{
            transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
          }}
        />
      </div>
    </div>
  );
}
