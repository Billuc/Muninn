import { h } from "preact";
import type { JSX } from "preact";

export type InputProps = {
  value?: string;
  placeholder?: string;
  type?: string;
  ariaLabel?: string;
  onInput?: (event: Event) => void;
  onChange?: (event: Event) => void;
  onBlur?: (event: FocusEvent) => void;
  onKeyDown?: (event: KeyboardEvent) => void;
  disabled?: boolean;
  invalid?: boolean;
  class?: string;
  min?: string;
  max?: string;
  step?: string;
  list?: string;
  accept?: string;
  multiple?: boolean;
  autoComplete?: string;
} & Pick<JSX.HTMLAttributes<HTMLInputElement>, "aria-invalid" | "aria-label">;

export default function Input({
  value,
  placeholder,
  type = "text",
  onInput,
  onChange,
  disabled = false,
  invalid = false,
  class: className = "",
  ...rest
}: InputProps) {
  const classes = ["input"];
  if (className) classes.push(className);

  return (
    <input
      class={classes.join(" ")}
      type={type}
      value={value}
      placeholder={placeholder}
      onInput={onInput}
      onChange={onChange}
      disabled={disabled}
      aria-invalid={invalid}
      {...rest}
    />
  );
}
