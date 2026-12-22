import { type KeyboardEvent, type PointerEvent, useEffect, useRef } from 'react';
import { CROP_KEY_STEP } from '@/config';
import { drawCrop } from '@/lib/image-processing';
import { movedBy, type Position, type Rect, type Size } from '@/utils/image-crop';

interface CropCanvasProps {
  image: ImageBitmap;
  crop: Rect;
  size: Size;
  className?: string;
}

export function CropCanvas({ image, crop, size, className }: CropCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const context = canvasRef.current?.getContext('2d');
    if (context) drawCrop(context, image, crop, size);
  }, [image, crop, size]);

  return <canvas ref={canvasRef} width={size.width} height={size.height} className={className} />;
}

const ARROWS: Partial<Record<string, Position>> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

const SURFACE = 'absolute inset-0 size-full cursor-grab touch-none active:cursor-grabbing';

interface DragSurfaceProps {
  source: Size;
  crop: Rect;
  position: Position;
  onMove: (position: Position) => void;
  focusable: boolean;
  describedBy?: string;
}

export function DragSurface({
  source,
  crop,
  position,
  onMove,
  focusable,
  describedBy,
}: DragSurfaceProps) {
  const dragFrom = useRef<Position | null>(null);

  const moveBy = (deltaX: number, deltaY: number) =>
    onMove(movedBy(source, crop, position, deltaX, deltaY));

  const startDrag = (event: PointerEvent<HTMLElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragFrom.current = { x: event.clientX, y: event.clientY };
  };

  const drag = (event: PointerEvent<HTMLElement>) => {
    const from = dragFrom.current;
    if (!from) return;
    const { width, height } = event.currentTarget.getBoundingClientRect();
    // La foto cubre la vista como en el sitio, así que el lado que la llena marca la escala.
    const scale = crop.width / Math.max(width, height * (crop.width / crop.height));
    dragFrom.current = { x: event.clientX, y: event.clientY };
    moveBy((event.clientX - from.x) * scale, (event.clientY - from.y) * scale);
  };

  const stopDrag = () => {
    dragFrom.current = null;
  };

  const nudge = (event: KeyboardEvent<HTMLElement>) => {
    const arrow = ARROWS[event.key];
    if (!arrow) return;
    event.preventDefault();
    const step = crop.width * CROP_KEY_STEP;
    moveBy(arrow.x * step, arrow.y * step);
  };

  const pointer = {
    onPointerDown: startDrag,
    onPointerMove: drag,
    onPointerUp: stopDrag,
    onPointerCancel: stopDrag,
  };

  return focusable ? (
    <button
      type="button"
      aria-label="Mover la foto"
      aria-describedby={describedBy}
      onKeyDown={nudge}
      className={SURFACE}
      {...pointer}
    />
  ) : (
    <div aria-hidden="true" className={SURFACE} {...pointer} />
  );
}
