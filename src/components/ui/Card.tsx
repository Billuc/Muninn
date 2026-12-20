import { h } from "preact";

export type CardProps = {
  children: preact.ComponentChildren;
  padded?: boolean;
  class?: string;
};

export default function Card({ children, padded = true, class: className = "" }: CardProps) {
  const classes = ["card"];
  if (padded) classes.push("card-padded");
  if (className) classes.push(className);

  return <div class={classes.join(" ")}>{children}</div>;
}
