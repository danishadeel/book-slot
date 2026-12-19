"use client";

import { useId } from "react";
import ReactSelect, { type GroupBase, type Props, type StylesConfig } from "react-select";
import ReactAsyncSelect, { type AsyncProps } from "react-select/async";

export type Option<T = string> = { value: T; label: string };

/** react-select dressed like the Bootstrap inputs. */
const looks = <O,>(): StylesConfig<O, false> => ({
  control: (base, { isFocused }) => ({
    ...base,
    minHeight: "2.9rem",
    backgroundColor: "var(--pc-surface)",
    borderRadius: "var(--bs-border-radius)",
    borderColor: isFocused ? "var(--bs-primary)" : "var(--bs-border-color)",
    boxShadow: isFocused ? "0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.25)" : "none",
    "&:hover": { borderColor: "var(--bs-primary)" },
  }),
  menu: (base) => ({ ...base, zIndex: 10, backgroundColor: "var(--pc-surface)", borderRadius: "var(--bs-border-radius)", overflow: "hidden" }),
  option: (base, { isSelected, isFocused }) => ({
    ...base,
    color: isSelected ? "#fff" : "var(--pc-ink)",
    background: isSelected ? "var(--bs-primary)" : isFocused ? "var(--pc-primary-subtle)" : "var(--pc-surface)",
  }),
  placeholder: (base) => ({ ...base, color: "var(--pc-muted)" }),
  singleValue: (base) => ({ ...base, color: "var(--pc-ink)" }),
  input: (base) => ({ ...base, color: "var(--pc-ink)" }),
});

export function Select<O>(props: Props<O, false>) {
  return <ReactSelect<O, false> instanceId={useId()} styles={looks<O>()} isSearchable={false} menuPlacement="auto" {...props} />;
}

export function AsyncSelect<O>(props: AsyncProps<O, false, GroupBase<O>>) {
  return <ReactAsyncSelect<O, false> instanceId={useId()} styles={looks<O>()} {...props} />;
}
