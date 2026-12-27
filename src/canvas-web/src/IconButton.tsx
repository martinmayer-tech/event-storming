import { useEffect, type ButtonHTMLAttributes, type Ref } from "react";
import { Icon, type IconName } from "./Icon";
import { installTooltips } from "./tooltip";

type IconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "aria-label"> & {
  icon: IconName;
  /** The accessible name, which the tooltip also shows. */
  label: string;
  /** `danger` marks an action that removes something. */
  tone?: "default" | "danger";
  ref?: Ref<HTMLButtonElement>;
};

/**
 * A button that shows an icon in place of words, for a routine action such as rename or delete
 * (ADR-0185). It keeps its name in `aria-label`, shows that name as a tooltip on hover and on
 * keyboard focus, and has a hit target of at least 32 px.
 */
export function IconButton({ icon, label, tone = "default", className, type = "button", ref, ...rest }: IconButtonProps) {
  useEffect(() => installTooltips(), []);
  const classes = ["es-icon-button", tone === "danger" ? "es-icon-button-danger" : "", className ?? ""]
    .filter(Boolean)
    .join(" ");
  return (
    <button ref={ref} type={type} className={classes} aria-label={label} data-tooltip={label} {...rest}>
      <Icon name={icon} />
    </button>
  );
}
