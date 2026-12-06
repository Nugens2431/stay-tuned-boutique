import { MEASUREMENT_FIELDS } from "@/lib/site";
import type { Measurements } from "@/db/schema";

export function MeasurementFields({ value, onChange, namePrefix }: {
  value?: Measurements; onChange?: (m: Measurements) => void; namePrefix?: string;
}) {
  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {MEASUREMENT_FIELDS.map((f) => (
          <label key={f.key} className="block">
            <span className="label">{f.label}{f.key === "bust" && " *"}</span>
            <input
              name={namePrefix ? `${namePrefix}${f.key}` : undefined}
              inputMode="decimal" placeholder="inches" className="field py-2.5" maxLength={10}
              value={value ? (value[f.key] ?? "") : undefined}
              onChange={onChange ? (e) => onChange({ ...value, [f.key]: e.target.value }) : undefined}
            />
          </label>
        ))}
      </div>
      <label className="mt-3 block">
        <span className="label">Notes for the tailor</span>
        <textarea name={namePrefix ? `${namePrefix}notes` : undefined} rows={2} maxLength={500} className="field"
          placeholder="e.g. loose fit, add side pockets"
          value={value ? (value.notes ?? "") : undefined}
          onChange={onChange ? (e) => onChange({ ...value, notes: e.target.value }) : undefined} />
      </label>
      <p className="mt-2 text-xs text-muted">All measurements in inches. Not sure? Leave the rest blank and we’ll call you to confirm.</p>
    </div>
  );
}
