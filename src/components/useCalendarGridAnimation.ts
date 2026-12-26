import { useEffect, useRef } from "preact/hooks";

export type CalendarGridAnimationDirection = "previous" | "next" | "fade";

function framesFor(direction: CalendarGridAnimationDirection): Keyframe[] {
  if (direction === "fade") {
    return [
      { opacity: 0, transform: "translateY(4px)" },
      { opacity: 1, transform: "translateY(0)" },
    ];
  }
  const offset = direction === "previous" ? -24 : 24;
  return [
    { opacity: 0, transform: `translateX(${offset}px)` },
    { opacity: 1, transform: "translateX(0)" },
  ];
}

export default function useCalendarGridAnimation(anchor: string, view: string) {
  const gridRef = useRef<HTMLDivElement>(null);
  const directionRef = useRef<CalendarGridAnimationDirection | null>(null);

  useEffect(() => {
    const grid = gridRef.current;
    const direction = directionRef.current;
    directionRef.current = null;
    if (!grid || !direction || typeof grid.animate !== "function") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const animation = grid.animate(framesFor(direction), {
      duration: direction === "fade" ? 160 : 180,
      easing: "ease-out",
    });
    return () => animation.cancel();
  }, [anchor, view]);

  function animate(direction: CalendarGridAnimationDirection) {
    directionRef.current = direction;
  }

  return { gridRef, animate };
}
