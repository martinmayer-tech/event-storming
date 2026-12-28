import { act, fireEvent, within } from "@testing-library/react";

/** The kind ids of a kind picker's options, read from an open list (ADR-0188). */
export function pickerKinds(picker: HTMLElement): string[] {
  const wasOpen = picker.getAttribute("aria-expanded") === "true";
  if (!wasOpen) fireEvent.click(picker);
  const list = listOf(picker);
  const kinds = within(list)
    .getAllByRole("option")
    .map((option) => option.dataset.kind ?? "");
  if (!wasOpen) fireEvent.click(picker);
  return kinds;
}

/** The names of a kind picker's options, in list order. */
export function pickerNames(picker: HTMLElement): string[] {
  const wasOpen = picker.getAttribute("aria-expanded") === "true";
  if (!wasOpen) fireEvent.click(picker);
  const names = within(listOf(picker))
    .getAllByRole("option")
    .map((option) => option.textContent ?? "");
  if (!wasOpen) fireEvent.click(picker);
  return names;
}

/** The kind a picker shows as chosen. */
export function pickerValue(picker: HTMLElement): string {
  return (picker as HTMLButtonElement).value;
}

/** Opens the picker with a press and chooses a kind with a press on its option. */
export function chooseKind(picker: HTMLElement, kind: string): void {
  act(() => {
    fireEvent.click(picker);
  });
  const option = within(listOf(picker))
    .getAllByRole("option")
    .find((item) => item.dataset.kind === kind);
  if (!option) throw new Error(`The picker offers no ${kind}`);
  fireEvent.click(option);
}

/** The listbox a picker controls. It exists only while the picker is open. */
export function listOf(picker: HTMLElement): HTMLElement {
  const id = picker.getAttribute("aria-controls");
  const list = id ? picker.ownerDocument.getElementById(id) : null;
  if (!list) throw new Error("The kind picker is closed");
  return list;
}
