import { Fragment, h } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { yearRange } from "../data/calendar";
import Button from "./ui/Button";
import CalendarScrollPicker from "./CalendarScrollPicker";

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

const MONTH_OPTIONS = MONTHS.map((label, index) => ({ value: index + 1, label }));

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
  const [draftYear, setDraftYear] = useState(year);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  function showPicker() {
    setDraftMonth(month);
    setDraftYear(year);
    setOpen(true);
  }

  function submit(event: Event) {
    event.preventDefault();
    onSelect(draftYear, draftMonth);
    setOpen(false);
  }

  const yearOptions = yearRange(year).map((value) => ({ value, label: String(value) }));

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
            <CalendarScrollPicker
              label="Month"
              items={MONTH_OPTIONS}
              value={draftMonth}
              active={open}
              onChange={setDraftMonth}
            />
            <CalendarScrollPicker
              label="Year"
              items={yearOptions}
              value={draftYear}
              active={open}
              onChange={setDraftYear}
            />
          </div>
          <p class="calendar-month-picker-hint">Scroll a column or use the arrow keys.</p>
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
