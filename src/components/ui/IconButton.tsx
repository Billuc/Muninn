import { h } from "preact";

export type IconButtonProps = {
  label: string;
  onClick?: (event: MouseEvent) => void;
  disabled?: boolean;
  danger?: boolean;
  size?: "sm" | "md";
  active?: boolean;
  children: preact.ComponentChildren;
  class?: string;
};

export default function IconButton({
  label,
  onClick,
  disabled = false,
  danger = false,
  size = "md",
  active = false,
  children,
  class: className = "",
}: IconButtonProps) {
  const classes = ["icon-button"];
  if (danger) classes.push("icon-button-danger");
  if (size === "sm") classes.push("icon-button-sm");
  if (active) classes.push("is-favorite");
  if (className) classes.push(className);

  return (
    <button
      class={classes.join(" ")}
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
