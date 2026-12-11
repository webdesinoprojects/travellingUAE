"use client";

import { format } from "date-fns";
import { CalendarDays } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useI18n } from "@/components/providers/LocaleProvider";
import { cn } from "@/lib/utils";

/** Parse "YYYY-MM-DD" as a local date (no UTC shift). */
function parseIsoDate(value: string): Date | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return undefined;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function toIsoDate(date: Date) {
  return format(date, "yyyy-MM-dd");
}

/**
 * Calendar popover that reads and writes "YYYY-MM-DD" strings, so it slots
 * into the existing string-based form state and validators.
 */
export function DatePicker({
  id,
  value,
  onChange,
  placeholder = "Pick a date",
  notPast = false,
  minDate,
  invalid,
  describedBy,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  notPast?: boolean;
  /** Earliest selectable date as "YYYY-MM-DD" (e.g. the departure date). */
  minDate?: string;
  invalid?: boolean;
  describedBy?: string;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const selected = parseIsoDate(value);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const min = parseIsoDate(minDate ?? "");
  const earliest = min && (!notPast || min > today) ? min : notPast ? today : undefined;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          aria-invalid={invalid}
          aria-describedby={describedBy}
          className={cn(
            "h-11 w-full justify-start bg-background/60 px-3 font-normal",
            !selected && "text-muted-foreground",
          )}
        >
          <CalendarDays aria-hidden="true" className="text-muted-foreground" />
          {selected ? format(selected, "EEE, d MMM yyyy") : t(placeholder)}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={selected}
          defaultMonth={selected ?? earliest}
          captionLayout="dropdown"
          startMonth={earliest ?? new Date(today.getFullYear() - 1, 0)}
          endMonth={new Date(today.getFullYear() + 2, 11)}
          disabled={earliest ? { before: earliest } : undefined}
          onSelect={(date) => {
            if (date) {
              onChange(toIsoDate(date));
              setOpen(false);
            }
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
