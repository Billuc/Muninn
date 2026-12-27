import { h } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { monthDelta } from "../data/calendar";
import Button from "./ui/Button";
import Field from "./ui/Field";
import Input from "./ui/Input";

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

type CalendarMonthYearDialogProps = {
  year: number;
  month: number;
  onNavigate: (delta: number) => void;
  onClose: () => void;
};

export default function CalendarMonthYearDialog({
  year,
  month,
  onNavigate,
  onClose,
}: CalendarMonthYearDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [selectedMonth, setSelectedMonth] = useState(month);
  const [yearValue, setYearValue] = useState(String(year));
  const yearValid = /^\d{4}$/.test(yearValue) && Number(yearValue) >= 1000;

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  function submit(event: Event) {
    event.preventDefault();
    if (!yearValid) return;
    const delta = monthDelta(year, month, Number(yearValue), selectedMonth);
    if (delta !== 0) onNavigate(delta);
    dialogRef.current?.close();
  }

  return (
    <dialog
      ref={dialogRef}
      class="calendar-month-picker-dialog"
      aria-label="Choose month and year"
      onClose={onClose}
    >
      <form class="calendar-month-picker-form" onSubmit={submit}>
        <h2 class="calendar-month-picker-title">Go to month</h2>
        <div class="calendar-month-picker-fields">
          <Field label="Month">
            <select
              class="input"
              aria-label="Month"
              value={selectedMonth}
              onChange={(event) =>
                setSelectedMonth(Number((event.target as HTMLSelectElement).value))
              }
            >
              {MONTHS.map((monthName, index) => (
                <option key={monthName} value={index + 1}>
                  {monthName}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Year" error={yearValid ? undefined : "Enter a year from 1000 to 9999."}>
            <Input
              aria-label="Year"
              type="number"
              min="1000"
              max="9999"
              step="1"
              value={yearValue}
              invalid={!yearValid}
              onInput={(event) => setYearValue((event.target as HTMLInputElement).value)}
            />
          </Field>
        </div>
        <div class="calendar-month-picker-actions">
          <Button variant="primary" size="sm" type="submit" disabled={!yearValid}>
            Go
          </Button>
          <Button variant="ghost" size="sm" onClick={() => dialogRef.current?.close()}>
            Cancel
          </Button>
        </div>
      </form>
    </dialog>
  );
}
