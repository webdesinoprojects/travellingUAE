"use client";

import { Minus, Plus } from "lucide-react";

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";

/** Integer input with -/+ buttons. Value is a string to match form state. */
export function NumberStepper({
  id,
  value,
  onChange,
  min = 0,
  max = 99,
  label,
  invalid,
  describedBy,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  min?: number;
  max?: number;
  label: string;
  invalid?: boolean;
  describedBy?: string;
}) {
  const current = /^\d+$/.test(value) ? Number(value) : null;
  const step = (delta: number) => {
    const base = current ?? min;
    onChange(String(Math.min(max, Math.max(min, base + delta))));
  };

  return (
    <InputGroup className="h-11 bg-background/60">
      <InputGroupAddon>
        <InputGroupButton
          size="icon-sm"
          aria-label={`Decrease ${label}`}
          disabled={current !== null && current <= min}
          onClick={() => step(-1)}
        >
          <Minus />
        </InputGroupButton>
      </InputGroupAddon>
      <InputGroupInput
        id={id}
        inputMode="numeric"
        className="text-center font-semibold tabular-nums"
        value={value}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, "").slice(0, 3))}
        aria-invalid={invalid}
        aria-describedby={describedBy}
      />
      <InputGroupAddon align="inline-end">
        <InputGroupButton
          size="icon-sm"
          aria-label={`Increase ${label}`}
          disabled={current !== null && current >= max}
          onClick={() => step(1)}
        >
          <Plus />
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  );
}
