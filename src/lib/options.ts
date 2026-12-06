import type { CustomOptionGroup } from "@/db/schema";

/** True when the group should be visible for the current selections. */
export function isOptionVisible(g: CustomOptionGroup, selected: Record<string, string>) {
  return !g.showIf || selected[g.showIf.group] === g.showIf.choice;
}

/** A group the customer types into (no fixed choices). */
export const isFreeText = (g: CustomOptionGroup) => g.type === "text" || (g.type === "select" && g.choices.length === 0);

/** Drops selections for groups that are hidden (e.g. blouse size after switching back to "Unstitched"). Repeats until stable for chained groups. */
export function pruneHidden(groups: CustomOptionGroup[], selected: Record<string, string>) {
  let cur = { ...selected };
  for (let i = 0; i < groups.length; i++) {
    const next = Object.fromEntries(Object.entries(cur).filter(([k]) => {
      const g = groups.find((x) => x.name === k);
      return g && isOptionVisible(g, cur);
    }));
    if (Object.keys(next).length === Object.keys(cur).length) return next;
    cur = next;
  }
  return cur;
}
