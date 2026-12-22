export interface Size {
  width: number;
  height: number;
}

export interface Rect extends Size {
  x: number;
  y: number;
}

export interface Position {
  x: number;
  y: number;
}

export const CENTER: Position = { x: 0.5, y: 0.5 };

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

export function baseCrop(source: Size, aspect: number): Size {
  return source.width / source.height > aspect
    ? { width: source.height * aspect, height: source.height }
    : { width: source.width, height: source.width / aspect };
}

export function cropRect(source: Size, aspect: number, position: Position): Rect {
  const { width, height } = baseCrop(source, aspect);

  return {
    x: (source.width - width) * clamp(position.x, 0, 1),
    y: (source.height - height) * clamp(position.y, 0, 1),
    width,
    height,
  };
}

export function minimumSize(target: Size, scale: number): Size {
  return { width: Math.round(target.width * scale), height: Math.round(target.height * scale) };
}

export function isLargeEnough(source: Size, target: Size, scale: number): boolean {
  const crop = baseCrop(source, target.width / target.height);
  return Math.ceil(crop.width) >= minimumSize(target, scale).width;
}

export const canMove = (source: Size, crop: Size) =>
  source.width - crop.width >= 1 || source.height - crop.height >= 1;

export function movedBy(
  source: Size,
  crop: Rect,
  position: Position,
  deltaX: number,
  deltaY: number,
): Position {
  const slackX = source.width - crop.width;
  const slackY = source.height - crop.height;

  return {
    x: slackX > 0 ? clamp(position.x - deltaX / slackX, 0, 1) : position.x,
    y: slackY > 0 ? clamp(position.y - deltaY / slackY, 0, 1) : position.y,
  };
}
