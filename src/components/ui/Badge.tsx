import { h } from "preact";

type BadgeVariant = "default" | "primary" | "star";

export type BadgeProps = {
  variant?: BadgeVariant;
  children: preact.ComponentChildren;
  class?: string;
};

const variantClass: Record<BadgeVariant, string> = {
  default: "",
  primary: "badge-primary",
  star: "badge-star",
};

export default function Badge({
  variant = "default",
  children,
  class: className = "",
}: BadgeProps) {
  const classes = ["badge"];
  if (variantClass[variant]) classes.push(variantClass[variant]);
  if (className) classes.push(className);

  return <span class={classes.join(" ")}>{children}</span>;
}
