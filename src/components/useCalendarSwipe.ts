import { useRef } from "preact/hooks";
import { calendarSwipeDirection } from "./calendarSwipe";
import type { CalendarSwipeDirection, CalendarSwipePoint } from "./calendarSwipe";

type SwipeStart = CalendarSwipePoint & { pointerId: number };

export default function useCalendarSwipe(onNavigate: (direction: CalendarSwipeDirection) => void) {
  const startRef = useRef<SwipeStart | null>(null);
  const swallowClickRef = useRef(false);

  function onPointerDown(event: PointerEvent) {
    if (event.button !== 0 || startRef.current) return;
    startRef.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
    swallowClickRef.current = false;
  }

  function onPointerUp(event: PointerEvent) {
    const start = startRef.current;
    startRef.current = null;
    if (!start || start.pointerId !== event.pointerId) return;
    const direction = calendarSwipeDirection(start, { x: event.clientX, y: event.clientY });
    if (!direction) return;
    swallowClickRef.current = true;
    onNavigate(direction);
  }

  function onPointerCancel(event: PointerEvent) {
    if (startRef.current?.pointerId === event.pointerId) startRef.current = null;
    swallowClickRef.current = false;
  }

  function onPointerLeave(event: PointerEvent) {
    if (startRef.current?.pointerId === event.pointerId) startRef.current = null;
  }

  function onClickCapture(event: MouseEvent) {
    if (!swallowClickRef.current) return;
    swallowClickRef.current = false;
    event.preventDefault();
    event.stopPropagation();
  }

  return { onPointerDown, onPointerUp, onPointerCancel, onPointerLeave, onClickCapture };
}
