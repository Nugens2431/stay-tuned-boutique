import type { CustomOptionGroup } from "@/db/schema";

/** Checkbox groups store their ticked choices as one string: "Feeding zip, Padded". */
export const MULTI_SEP = ", ";

export const isMulti = (g: CustomOptionGroup) => g.type === "checkboxes";

/** A group the customer types into (no fixed choices). */
export const isFreeText = (g: CustomOptionGroup) => g.type === "text" || (g.type === "select" && g.choices.length === 0);

/** The labels currently chosen in a group (0–n for checkboxes, 0–1 otherwise). */
export function chosenLabels(g: CustomOptionGroup | undefined, raw: string | undefined) {
  const v = raw?.trim();
  if (!v) return [];
  return g && isMulti(g) ? v.split(MULTI_SEP).map((x) => x.trim()).filter(Boolean) : [v];
}

/** True when the group should be visible for the current selections. */
export function isOptionVisible(g: CustomOptionGroup, selected: Record<string, string>, groups?: CustomOptionGroup[]) {
  if (!g.showIf) return true;
  const parent = groups?.find((x) => x.name === g.showIf!.group);
  const v = selected[g.showIf.group];
  return v === g.showIf.choice || chosenLabels(parent ?? { name: "", required: false, type: "checkboxes", choices: [] }, v).includes(g.showIf.choice);
}

/** Price added by a group's current selection (paise). */
export function optionDelta(g: CustomOptionGroup, raw: string | undefined) {
  if (isFreeText(g)) return 0;
  return chosenLabels(g, raw).reduce((s, l) => s + (g.choices.find((c) => c.label === l)?.priceDelta ?? 0), 0);
}

/** Drops selections for groups that are hidden (e.g. waist after un-ticking "Wrap on saree"). Repeats until stable for chained groups. */
export function pruneHidden(groups: CustomOptionGroup[], selected: Record<string, string>) {
  let cur = { ...selected };
  for (let i = 0; i < groups.length; i++) {
    const next = Object.fromEntries(Object.entries(cur).filter(([k]) => {
      const g = groups.find((x) => x.name === k);
      return g && isOptionVisible(g, cur, groups);
    }));
    if (Object.keys(next).length === Object.keys(cur).length) return next;
    cur = next;
  }
  return cur;
}

/** Initial selections: a required dropdown that's visible from the start opens on its first choice (e.g. "Unstitched blouse"). */
export function initialOptions(groups: CustomOptionGroup[]) {
  return Object.fromEntries(groups.filter((g) => g.required && g.type === "select" && !g.showIf && g.choices.length).map((g) => [g.name, g.choices[0].label]));
}
