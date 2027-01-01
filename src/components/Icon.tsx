import { h } from "preact";
import type { JSX } from "preact";
import { useUtilsContext } from "noxt/runtime";

const iconAssets = {
  "app-window": "/assets/icons/app-window.svg",
  "app-window-plus": "/assets/icons/app-window-plus.svg",
  "arrow-down": "/assets/icons/arrow-down.svg",
  "arrow-up": "/assets/icons/arrow-up.svg",
  "arrow-up-down": "/assets/icons/arrow-up-down.svg",
  "calendar-days": "/assets/icons/calendar-days.svg",
  "calendar-plus": "/assets/icons/calendar-plus.svg",
  "calendar-week": "/assets/icons/calendar-week.svg",
  check: "/assets/icons/check.svg",
  "check-check": "/assets/icons/check-check.svg",
  "chevron-left": "/assets/icons/chevron-left.svg",
  "chevron-right": "/assets/icons/chevron-right.svg",
  copy: "/assets/icons/copy.svg",
  ellipsis: "/assets/icons/ellipsis.svg",
  eye: "/assets/icons/eye.svg",
  "eye-off": "/assets/icons/eye-off.svg",
  file: "/assets/icons/file.svg",
  "grip-vertical": "/assets/icons/grip-vertical.svg",
  house: "/assets/icons/house.svg",
  "image-plus": "/assets/icons/image-plus.svg",
  image: "/assets/icons/image.svg",
  key: "/assets/icons/key.svg",
  "layout-grid": "/assets/icons/layout-grid.svg",
  "list-plus": "/assets/icons/list-plus.svg",
  "list-todo": "/assets/icons/list-todo.svg",
  "maximize-2": "/assets/icons/maximize-2.svg",
  pencil: "/assets/icons/pencil.svg",
  plus: "/assets/icons/plus.svg",
  "settings-2": "/assets/icons/settings-2.svg",
  sparkles: "/assets/icons/sparkles.svg",
  "star-filled": "/assets/icons/star-filled.svg",
  star: "/assets/icons/star.svg",
  "sticky-note": "/assets/icons/sticky-note.svg",
  "sticky-note-plus": "/assets/icons/sticky-note-plus.svg",
  tag: "/assets/icons/tag.svg",
  trash: "/assets/icons/trash.svg",
  x: "/assets/icons/x.svg",
} as const;

export type IconName = keyof typeof iconAssets;

type IconProps = {
  name: IconName;
};

export default function Icon({ name }: IconProps) {
  const { asset } = useUtilsContext();
  const style = {
    "--icon-image": `url("${asset(iconAssets[name])}")`,
  } as JSX.CSSProperties;

  return <span class="icon" aria-hidden="true" style={style} />;
}
