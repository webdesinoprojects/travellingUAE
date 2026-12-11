"use client";

import { Phone } from "lucide-react";

import { useI18n } from "@/components/providers/LocaleProvider";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

/** Common markets first (Gulf, South Asia), then the rest alphabetically. */
export const DIAL_CODES: Array<{ code: string; country: string; flag: string }> = [
  { code: "+971", country: "UAE", flag: "🇦🇪" },
  { code: "+966", country: "Saudi Arabia", flag: "🇸🇦" },
  { code: "+974", country: "Qatar", flag: "🇶🇦" },
  { code: "+965", country: "Kuwait", flag: "🇰🇼" },
  { code: "+973", country: "Bahrain", flag: "🇧🇭" },
  { code: "+968", country: "Oman", flag: "🇴🇲" },
  { code: "+91", country: "India", flag: "🇮🇳" },
  { code: "+92", country: "Pakistan", flag: "🇵🇰" },
  { code: "+880", country: "Bangladesh", flag: "🇧🇩" },
  { code: "+94", country: "Sri Lanka", flag: "🇱🇰" },
  { code: "+977", country: "Nepal", flag: "🇳🇵" },
  { code: "+63", country: "Philippines", flag: "🇵🇭" },
  { code: "+20", country: "Egypt", flag: "🇪🇬" },
  { code: "+962", country: "Jordan", flag: "🇯🇴" },
  { code: "+961", country: "Lebanon", flag: "🇱🇧" },
  { code: "+90", country: "Turkey", flag: "🇹🇷" },
  { code: "+44", country: "United Kingdom", flag: "🇬🇧" },
  { code: "+1", country: "USA / Canada", flag: "🇺🇸" },
  { code: "+49", country: "Germany", flag: "🇩🇪" },
  { code: "+33", country: "France", flag: "🇫🇷" },
  { code: "+61", country: "Australia", flag: "🇦🇺" },
  { code: "+7", country: "Russia / Kazakhstan", flag: "🇷🇺" },
  { code: "+86", country: "China", flag: "🇨🇳" },
  { code: "+60", country: "Malaysia", flag: "🇲🇾" },
  { code: "+65", country: "Singapore", flag: "🇸🇬" },
  { code: "+27", country: "South Africa", flag: "🇿🇦" },
  { code: "+234", country: "Nigeria", flag: "🇳🇬" },
  { code: "+254", country: "Kenya", flag: "🇰🇪" },
];

/**
 * Dial-code picker plus national number. Values stay separate so callers can
 * validate them individually; join with a space when sending.
 */
export function PhoneInput({
  id,
  code,
  number,
  onCodeChange,
  onNumberChange,
  invalid,
  describedBy,
}: {
  id: string;
  code: string;
  number: string;
  onCodeChange: (value: string) => void;
  onNumberChange: (value: string) => void;
  invalid?: boolean;
  describedBy?: string;
}) {
  const { t } = useI18n();
  const selected = DIAL_CODES.find((item) => item.code === code);

  return (
    <div className="flex gap-2">
      <Select value={selected ? code : undefined} onValueChange={onCodeChange}>
        <SelectTrigger
          aria-label={t("Country dialing code")}
          aria-invalid={invalid}
          className="!h-11 w-[108px] shrink-0 bg-background/60"
        >
          {/* Trigger shows only flag + code so 1-, 2- and 3-digit codes all fit
              the same width; the country name stays in the dropdown list. */}
          <SelectValue placeholder={t("Code")}>
            {selected ? (
              <span className="flex items-center gap-1.5">
                <span aria-hidden="true">{selected.flag}</span>
                <span className="font-semibold tabular-nums">{selected.code}</span>
              </span>
            ) : null}
          </SelectValue>
        </SelectTrigger>
        <SelectContent className="max-h-72">
          {DIAL_CODES.map((item) => (
            <SelectItem key={item.code + item.country} value={item.code}>
              <span aria-hidden="true">{item.flag}</span>
              <span className="w-11 font-semibold tabular-nums">{item.code}</span>
              <span className="text-muted-foreground">{t(item.country)}</span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <InputGroup className="h-11 bg-background/60">
        <InputGroupAddon>
          <Phone aria-hidden="true" />
        </InputGroupAddon>
        <InputGroupInput
          id={id}
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          placeholder="50 123 4567"
          value={number}
          onChange={(event) =>
            onNumberChange(event.target.value.replace(/[^\d\s-]/g, "").slice(0, 20))
          }
          aria-invalid={invalid}
          aria-describedby={describedBy}
        />
      </InputGroup>
    </div>
  );
}
