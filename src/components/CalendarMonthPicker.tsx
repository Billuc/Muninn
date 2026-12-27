import { Fragment, h } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import Button from "./ui/Button";
import Field from "./ui/Field";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

type CalendarMonthPickerProps = {
  year: number;
  month: number;
  label: string;
  onSelect: (year: number, month: number) => void;
};

export default function CalendarMonthPicker({
  year,
  month,
  label,
  onSelect,
}: CalendarMonthPickerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [draftMonth, setDraftMonth] = useState(month);
  const [draftYear, setDraftYear] = useState(String(year));

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  function showPicker() {
    setDraftMonth(month);
    setDraftYear(String(year));
    setOpen(true);
  }

  function submit(event: Event) {
    event.preventDefault();
    const selectedYear = Number(draftYear);
    if (!Number.isInteger(selectedYear) || selectedYear < 1000 || selectedYear > 9999) return;
    onSelect(selectedYear, draftMonth);
    setOpen(false);
  }

  return (
    <Fragment>
      <h2 class="calendar-label">
        <button
          type="button"
          class="calendar-month-trigger"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls="calendar-month-picker"
          onClick={showPicker}
        >
          {label}
          <span class="calendar-month-trigger-arrow" aria-hidden="true">
            ▾
          </span>
        </button>
      </h2>
      <dialog
        id="calendar-month-picker"
        ref={dialogRef}
        class="calendar-month-picker-dialog"
        aria-label="Choose month and year"
        onClose={() => setOpen(false)}
      >
        <form class="calendar-month-picker-form" onSubmit={submit}>
          <h2 class="calendar-month-picker-title">Choose month and year</h2>
          <div class="calendar-month-picker-fields">
            <Field label="Month">
              <select
                class="input"
                aria-label="Month"
                value={draftMonth}
                onChange={(event) =>
                  setDraftMonth(Number((event.target as HTMLSelectElement).value))
                }
              >
                {MONTHS.map((name, index) => (
                  <option key={name} value={index + 1}>
                    {name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Year">
              <input
                class="input"
                aria-label="Year"
                type="number"
                min="1000"
                max="9999"
                step="1"
                required
                value={draftYear}
                onInput={(event) => setDraftYear((event.target as HTMLInputElement).value)}
              />
            </Field>
          </div>
          <div class="calendar-month-picker-actions">
            <Button type="submit" size="sm">
              Apply
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
              Cancel
            </Button>
          </div>
        </form>
      </dialog>
    </Fragment>
  );
}
