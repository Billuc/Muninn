import { h } from "preact";
import type { JSX } from "preact";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "danger-solid";
type ButtonSize = "sm" | "md";

export type ButtonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  onClick?: (event: MouseEvent) => void;
  children: preact.ComponentChildren;
  class?: string;
  ariaLabel?: string;
} & Pick<JSX.HTMLAttributes<HTMLButtonElement>, "aria-pressed" | "aria-label">;

const variantClass: Record<ButtonVariant, string> = {
  primary: "button-primary",
  secondary: "button-secondary",
  ghost: "button-ghost",
  danger: "button-danger",
  "danger-solid": "button-danger-solid",
};

export default function Button({
  variant = "primary",
  size = "md",
  type = "button",
  disabled = false,
  onClick,
  children,
  class: className = "",
  ...rest
}: ButtonProps) {
  const classes = ["button", variantClass[variant]];
  if (size === "sm") classes.push("button-sm");
  if (className) classes.push(className);

  return (
    <button class={classes.join(" ")} type={type} disabled={disabled} onClick={onClick} {...rest}>
      {children}
    </button>
  );
}
