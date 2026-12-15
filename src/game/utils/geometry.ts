export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Intersección entre dos rectángulos alineados a los ejes (AABB). */
export function intersects(a: Rect, b: Rect): boolean {
  return (
    a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y
  );
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

let idCounter = 0;
export function nextId(): number {
  idCounter += 1;
  return idCounter;
}