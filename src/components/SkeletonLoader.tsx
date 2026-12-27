import { h } from "preact";

export type SkeletonLoaderProps = {
  count: number;
  class?: string;
  label?: string;
  variant?:
    | "action"
    | "block"
    | "calendar"
    | "card"
    | "line"
    | "list"
    | "media"
    | "theme"
    | "title"
    | "toolbar";
};

export default function SkeletonLoader({
  count,
  class: className = "",
  label = "Loading",
  variant = "line",
}: SkeletonLoaderProps) {
  const classes = ["skeleton-loader", `skeleton-loader-${variant}`];
  if (className) classes.push(className);

  return (
    <div class={classes.join(" ")} role="status" aria-label={label}>
      {Array.from({ length: count }, (_, index) => (
        <span class="skeleton-loader-item" aria-hidden="true" key={index} />
      ))}
    </div>
  );
}
