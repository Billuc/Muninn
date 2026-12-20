import { h } from "preact";

export type FieldProps = {
  label: string;
  error?: string;
  children: preact.ComponentChildren;
  class?: string;
};

export default function Field({ label, error, children, class: className = "" }: FieldProps) {
  const classes = ["field"];
  if (className) classes.push(className);

  return (
    <label class={classes.join(" ")}>
      <span>{label}</span>
      {children}
      {error ? <p class="field-error">{error}</p> : null}
    </label>
  );
}
