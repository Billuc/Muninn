export interface CalendarSwipePoint {
  x: number;
  y: number;
}

export type CalendarSwipeDirection = -1 | 1;

const MIN_HORIZONTAL_DISTANCE = 48;
const MIN_HORIZONTAL_RATIO = 1.25;

export function calendarSwipeDirection(
  start: CalendarSwipePoint,
  end: CalendarSwipePoint,
): CalendarSwipeDirection | null {
  const deltaX = end.x - start.x;
  const deltaY = end.y - start.y;
  if (
    Math.abs(deltaX) < MIN_HORIZONTAL_DISTANCE ||
    Math.abs(deltaX) <= Math.abs(deltaY) * MIN_HORIZONTAL_RATIO
  ) {
    return null;
  }
  return deltaX < 0 ? 1 : -1;
}
