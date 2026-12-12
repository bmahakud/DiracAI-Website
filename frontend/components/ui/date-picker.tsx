
"use client";

import { useState } from "react";
import { DayPicker } from "react-day-picker";
import { format, parseISO, isValid } from "date-fns";
import { CalendarDays } from "lucide-react";
import "react-day-picker/style.css";

interface DatePickerProps {
  value: string;
  onChange: (value: string) => void;
  minDate?: string;
  placeholder?: string;
  className?: string;
}

export function DatePicker({
  value,
  onChange,
  minDate,
  placeholder = "DD/MM/YYYY",
  className = "",
}: DatePickerProps) {
  const [open, setOpen] = useState(false);

  const selectedDate =
    value && isValid(parseISO(value)) ? parseISO(value) : undefined;

  const minimumDate =
    minDate && isValid(parseISO(minDate))
      ? parseISO(minDate)
      : undefined;

  return (
    <div className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="mt-1 flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm"
      >
        <span className={selectedDate ? "text-foreground" : "text-muted-foreground"}>
          {selectedDate
            ? format(selectedDate, "dd/MM/yyyy")
            : placeholder}
        </span>
        <CalendarDays className="h-4 w-4 text-gray-500" />
      </button>

      {open && (
        <div className="absolute left-0 top-full z-50 mt-2 rounded-md border bg-white p-3 shadow-lg">
          <DayPicker
            mode="single"
            selected={selectedDate}
            defaultMonth={selectedDate ?? minimumDate}
            disabled={minimumDate ? { before: minimumDate } : undefined}
            onSelect={(date) => {
              if (date) {
                onChange(format(date, "yyyy-MM-dd"));
                setOpen(false);
              }
            }}
          />
        </div>
      )}
    </div>
  );
}
