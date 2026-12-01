"use client";

import {
  AlertCircle,
  BedDouble,
  CheckCircle2,
  CreditCard,
  Flag,
  Loader2,
  Lock,
  Mail,
  Send,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";

import { PhoneInput } from "@/components/forms/phone-input";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
} from "@/components/ui/field";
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
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { CheckoutGuestRoom } from "@/types/itinerary";

type Props = {
  destinationSlug: string;
  tripSlug: string;
  travelDate?: string;
  travelersCount: number;
  tripPageHref: string;
  /** When provided, shows a "Pay with card" button that POSTs form data to this URL and redirects to Stripe. */
  stripeSessionPath?: string | null;
  /** Formatted total payable, e.g. "SAR 6,500". Shown in the pay button when stripeSessionPath is set. */
  checkoutAmountLabel?: string | null;
  /** Exact RateHawk room occupancy that must be supplied before card payment. */
  hotelOccupancy?: CheckoutGuestRoom[];
};

type FormState = "idle" | "submitting" | "success" | "error";
type PayState = "idle" | "redirecting" | "error";
type GuestFormGender = "" | "male" | "female";
type GuestFormGuest = {
  kind: "adult" | "child";
  age?: number;
  firstName: string;
  lastName: string;
  gender: GuestFormGender;
};
type GuestFormRoom = { guests: GuestFormGuest[] };

type Contact = {
  firstName: string;
  lastName: string;
  email: string;
  phoneCode: string;
  phoneNumber: string;
  nationality: string;
  message: string;
};

type Errors = Record<string, string>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NAME_PATTERN = /^[\p{L}\p{M}][\p{L}\p{M}' .-]*$/u;
const PLACEHOLDER_NAMES = new Set(["guest", "n/a", "na", "unknown"]);

function createGuestFormRooms(hotelOccupancy?: CheckoutGuestRoom[]): GuestFormRoom[] {
  return (hotelOccupancy ?? []).map((room) => ({
    guests: room.guests.map((guest) => ({
      kind: guest.kind,
      ...(guest.age != null ? { age: guest.age } : {}),
      firstName: "",
      lastName: "",
      gender: "",
    })),
  }));
}

function checkName(value: string, label: string): string | null {
  const cleaned = value.trim().replace(/\s+/g, " ");
  if (!cleaned) return `${label} is required.`;
  if (cleaned.length > 80) return `${label} must be 80 characters or less.`;
  if (!NAME_PATTERN.test(cleaned) || PLACEHOLDER_NAMES.has(cleaned.toLowerCase())) {
    return `Enter a real ${label.toLowerCase()} (letters only).`;
  }
  return null;
}

/** Mirrors the server rules in /api/bookings and the stripe-session route. */
function validate(contact: Contact, rooms: GuestFormRoom[], requireGuests: boolean): Errors {
  const errors: Errors = {};
  const first = checkName(contact.firstName, "First name");
  const last = checkName(contact.lastName, "Last name");
  if (first) errors.firstName = first;
  if (last) errors.lastName = last;

  const email = contact.email.trim();
  if (!EMAIL_PATTERN.test(email) || email.length > 180) {
    errors.email = "Enter a valid email address.";
  }

  const digits = contact.phoneNumber.replace(/[\s-]/g, "");
  if (!/^\+[1-9]\d{0,3}$/.test(contact.phoneCode)) {
    errors.phoneNumber = "Choose a country code.";
  } else if (!/^\d{6,15}$/.test(digits)) {
    errors.phoneNumber = "Enter 6-15 digits.";
  }

  if (contact.nationality.trim().length > 80) {
    errors.nationality = "Nationality must be 80 characters or less.";
  }

  if (contact.message.length > 2000) {
    errors.message = "Notes must be 2000 characters or less.";
  }

  if (requireGuests) {
    rooms.forEach((room, roomIndex) =>
      room.guests.forEach((guest, guestIndex) => {
        const key = `guest-${roomIndex}-${guestIndex}`;
        const firstError = checkName(guest.firstName, "First name");
        const lastError = checkName(guest.lastName, "Last name");
        if (firstError) errors[`${key}-firstName`] = firstError;
        if (lastError) errors[`${key}-lastName`] = lastError;
        if (!guest.gender) errors[`${key}-gender`] = "Select gender.";
      }),
    );
  }

  return errors;
}

export function CheckoutForm({
  destinationSlug,
  tripSlug,
  travelDate,
  travelersCount,
  tripPageHref,
  stripeSessionPath,
  checkoutAmountLabel,
  hotelOccupancy,
}: Props) {
  const [formState, setFormState] = useState<FormState>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [payState, setPayState] = useState<PayState>("idle");
  const [errors, setErrors] = useState<Errors>({});
  const [contact, setContact] = useState<Contact>({
    firstName: "",
    lastName: "",
    email: "",
    phoneCode: "+971",
    phoneNumber: "",
    nationality: "",
    message: "",
  });
  const [guestRooms, setGuestRooms] = useState<GuestFormRoom[]>(() =>
    createGuestFormRooms(hotelOccupancy),
  );
  const busy = formState === "submitting" || payState === "redirecting";
  const errorCount = Object.keys(errors).length;

  function clearError(key: string) {
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  function updateContact(key: keyof Contact, value: string) {
    setContact((current) => ({ ...current, [key]: value }));
    clearError(key === "phoneCode" ? "phoneNumber" : key);
  }

  function updateGuestField(
    roomIndex: number,
    guestIndex: number,
    field: "firstName" | "lastName" | "gender",
    value: string,
  ) {
    setGuestRooms((current) =>
      current.map((room, rIndex) =>
        rIndex !== roomIndex
          ? room
          : {
              guests: room.guests.map((guest, gIndex) =>
                gIndex !== guestIndex
                  ? guest
                  : field === "gender"
                    ? { ...guest, gender: value as GuestFormGender }
                    : { ...guest, [field]: value },
              ),
            },
      ),
    );
    clearError(`guest-${roomIndex}-${guestIndex}-${field}`);
  }

  /** Validates and focuses the first problem. Returns true when valid. */
  function check(requireGuests: boolean) {
    const nextErrors = validate(contact, guestRooms, requireGuests);
    setErrors(nextErrors);
    const first = Object.keys(nextErrors)[0];

    if (first) {
      const element = document.getElementById(`co-${first}`);
      element?.focus();
      element?.scrollIntoView({ block: "center", behavior: "smooth" });
      return false;
    }

    return true;
  }

  function contactPayload() {
    return {
      firstName: contact.firstName.trim().replace(/\s+/g, " "),
      lastName: contact.lastName.trim().replace(/\s+/g, " "),
      email: contact.email.trim().toLowerCase(),
      phone: `${contact.phoneCode} ${contact.phoneNumber.replace(/[\s-]/g, "")}`,
      nationality: contact.nationality.trim() || undefined,
      travelersCount,
      message: contact.message.trim() || undefined,
    };
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);

    // Enquiry path: hotel guest names are collected later by our team.
    if (!check(false)) return;

    setFormState("submitting");

    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          destinationSlug,
          tripSlug,
          travelDate: travelDate ?? undefined,
          ...contactPayload(),
        }),
      });

      if (!response.ok) {
        setFormState("error");
        setErrorMessage("We could not submit your request right now. Please try again or contact us directly.");
        return;
      }

      setFormState("success");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setFormState("error");
      setErrorMessage("A connection error occurred. Please check your internet and try again.");
    }
  }

  async function handlePayWithCard() {
    if (!stripeSessionPath) return;
    setErrorMessage(null);

    // Card payment books the hotel, so every guest name is required.
    if (!check(true)) return;

    setPayState("redirecting");

    try {
      const res = await fetch(stripeSessionPath, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          ...contactPayload(),
          ...(guestRooms.length > 0 ? { guestRooms } : {}),
        }),
      });

      if (!res.ok) {
        setPayState("error");
        return;
      }

      const json = (await res.json()) as { ok: boolean; data?: { url?: string } };
      if (json.ok && json.data?.url) {
        window.location.href = json.data.url;
      } else {
        setPayState("error");
      }
    } catch {
      setPayState("error");
    }
  }

  if (formState === "success") {
    return (
      <Card role="status" className="mt-6 items-center border-border bg-card px-6 py-10 text-center">
        <span className="grid size-14 place-items-center rounded-full bg-emerald-500/12 text-emerald-600 dark:text-emerald-300">
          <CheckCircle2 aria-hidden="true" className="size-8" />
        </span>
        <div>
          <h3 className="font-serif text-2xl font-bold">Request received</h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
            Thank you, {contact.firstName.trim() || "traveller"}. Our travel team will review your
            selected options and contact you at {contact.email.trim()} within 24 hours to confirm
            availability and next steps.
          </p>
        </div>
        <Button asChild size="lg">
          <a href={tripPageHref}>Back to trip</a>
        </Button>
      </Card>
    );
  }

  return (
    <Card className="mt-6 gap-0 overflow-hidden border-border bg-card/95 py-0 shadow-[0_16px_42px_rgb(7_23_57/0.08)] dark:shadow-[0_18px_48px_rgb(0_0_0/0.32)]">
      <form onSubmit={handleSubmit} noValidate>
        <CardContent className="px-5 py-6 sm:px-6">
          {errorCount > 0 ? (
            <Alert variant="destructive" className="mb-6">
              <AlertCircle />
              <AlertTitle>
                {errorCount === 1 ? "1 field needs attention" : `${errorCount} fields need attention`}
              </AlertTitle>
              <AlertDescription>Check the highlighted fields below.</AlertDescription>
            </Alert>
          ) : null}

          <FieldGroup>
            <FieldSet>
              <Legend step={1} title="Lead traveller" />
              <FieldDescription className="-mt-1">
                The person we contact about this booking. Names as on passport.
              </FieldDescription>
              <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
                <FormField id="co-firstName" label="First name" required error={errors.firstName}>
                  <IconInput
                    id="co-firstName"
                    icon={User}
                    value={contact.firstName}
                    onChange={(value) => updateContact("firstName", value)}
                    autoComplete="given-name"
                    maxLength={80}
                    placeholder="e.g. Aisha"
                    invalid={Boolean(errors.firstName)}
                  />
                </FormField>
                <FormField id="co-lastName" label="Last name" required error={errors.lastName}>
                  <IconInput
                    id="co-lastName"
                    value={contact.lastName}
                    onChange={(value) => updateContact("lastName", value)}
                    autoComplete="family-name"
                    maxLength={80}
                    placeholder="e.g. Khan"
                    invalid={Boolean(errors.lastName)}
                  />
                </FormField>
                <FormField id="co-email" label="Email" required error={errors.email}>
                  <IconInput
                    id="co-email"
                    icon={Mail}
                    type="email"
                    value={contact.email}
                    onChange={(value) => updateContact("email", value)}
                    autoComplete="email"
                    maxLength={180}
                    placeholder="you@example.com"
                    invalid={Boolean(errors.email)}
                  />
                </FormField>
                <FormField id="co-phoneNumber" label="Phone / WhatsApp" required error={errors.phoneNumber}>
                  <PhoneInput
                    id="co-phoneNumber"
                    code={contact.phoneCode}
                    number={contact.phoneNumber}
                    onCodeChange={(value) => updateContact("phoneCode", value)}
                    onNumberChange={(value) => updateContact("phoneNumber", value)}
                    invalid={Boolean(errors.phoneNumber)}
                  />
                </FormField>
                <FormField
                  id="co-nationality"
                  label="Nationality"
                  error={errors.nationality}
                  description="Helps us check visa requirements for your trip."
                  className="sm:col-span-2"
                >
                  <IconInput
                    id="co-nationality"
                    icon={Flag}
                    value={contact.nationality}
                    onChange={(value) => updateContact("nationality", value)}
                    maxLength={80}
                    placeholder="e.g. Emirati, Indian, British"
                    invalid={Boolean(errors.nationality)}
                  />
                </FormField>
              </div>

              <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm">
                <Users aria-hidden="true" className="size-4 text-primary" />
                <span className="font-semibold">
                  {travelersCount} {travelersCount === 1 ? "traveller" : "travellers"}
                </span>
                <span className="text-muted-foreground">from your package selection.</span>
                <a href={tripPageHref} className="ml-auto text-xs font-semibold text-primary underline-offset-4 hover:underline">
                  Change
                </a>
              </div>
            </FieldSet>

            {guestRooms.length > 0 ? (
              <>
                <FieldSeparator />
                <FieldSet>
                  <Legend step={2} title="Hotel guests" />
                  <FieldDescription className="-mt-1">
                    Required for card payment: the hotel books these exact names. Enter them as on
                    each passport.
                  </FieldDescription>
                  <div className="grid gap-4">
                    {guestRooms.map((room, roomIndex) => (
                      <div key={`room-${roomIndex}`} className="rounded-lg border border-border bg-muted/30 p-4">
                        <p className="flex items-center gap-2 text-sm font-bold">
                          <BedDouble aria-hidden="true" className="size-4 text-primary" />
                          Room {roomIndex + 1}
                          <Badge variant="secondary" className="ml-auto rounded-full">
                            {room.guests.length} {room.guests.length === 1 ? "guest" : "guests"}
                          </Badge>
                        </p>
                        <div className="mt-4 grid gap-5">
                          {room.guests.map((guest, guestIndex) => {
                            const key = `guest-${roomIndex}-${guestIndex}`;
                            const label =
                              guest.kind === "child"
                                ? `Child${guest.age != null ? ` (age ${guest.age})` : ""}`
                                : `Adult ${guestIndex + 1}`;

                            return (
                              <div key={key} className="grid gap-3">
                                <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">
                                  {label}
                                </p>
                                <div className="grid gap-3 sm:grid-cols-[1fr_1fr_140px]">
                                  <FormField id={`co-${key}-firstName`} label="First name" compact error={errors[`${key}-firstName`]}>
                                    <IconInput
                                      id={`co-${key}-firstName`}
                                      value={guest.firstName}
                                      onChange={(value) => updateGuestField(roomIndex, guestIndex, "firstName", value)}
                                      autoComplete="off"
                                      maxLength={80}
                                      placeholder="First name"
                                      invalid={Boolean(errors[`${key}-firstName`])}
                                    />
                                  </FormField>
                                  <FormField id={`co-${key}-lastName`} label="Last name" compact error={errors[`${key}-lastName`]}>
                                    <IconInput
                                      id={`co-${key}-lastName`}
                                      value={guest.lastName}
                                      onChange={(value) => updateGuestField(roomIndex, guestIndex, "lastName", value)}
                                      autoComplete="off"
                                      maxLength={80}
                                      placeholder="Last name"
                                      invalid={Boolean(errors[`${key}-lastName`])}
                                    />
                                  </FormField>
                                  <FormField id={`co-${key}-gender`} label="Gender" compact error={errors[`${key}-gender`]}>
                                    <Select
                                      value={guest.gender || undefined}
                                      onValueChange={(value) => updateGuestField(roomIndex, guestIndex, "gender", value)}
                                    >
                                      <SelectTrigger
                                        id={`co-${key}-gender`}
                                        aria-invalid={Boolean(errors[`${key}-gender`])}
                                        className="!h-11 w-full bg-background/60"
                                      >
                                        <SelectValue placeholder="Select" />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="male">Male</SelectItem>
                                        <SelectItem value="female">Female</SelectItem>
                                      </SelectContent>
                                    </Select>
                                  </FormField>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </FieldSet>
              </>
            ) : null}

            <FieldSeparator />

            <FieldSet>
              <Legend step={guestRooms.length > 0 ? 3 : 2} title="Special requests" />
              <FormField
                id="co-message"
                label="Notes for our team"
                error={errors.message}
                description="Dietary needs, room preferences, celebrations, accessibility..."
              >
                <div className="relative">
                  <Textarea
                    id="co-message"
                    value={contact.message}
                    onChange={(event) => updateContact("message", event.target.value)}
                    maxLength={2000}
                    placeholder="Anything that would make this trip better for you"
                    aria-invalid={Boolean(errors.message)}
                    className="min-h-28 resize-y bg-background/60 pb-6"
                  />
                  <span className="pointer-events-none absolute bottom-2 right-3 text-[11px] tabular-nums text-muted-foreground">
                    {contact.message.length}/2000
                  </span>
                </div>
              </FormField>
            </FieldSet>
          </FieldGroup>

          {errorMessage ? (
            <Alert variant="destructive" className="mt-6">
              <AlertCircle />
              <AlertTitle>Not sent</AlertTitle>
              <AlertDescription>{errorMessage}</AlertDescription>
            </Alert>
          ) : null}
        </CardContent>

        <CardFooter className="flex-col gap-3 border-t border-border bg-muted/30 px-5 py-5 sm:px-6">
          {stripeSessionPath ? (
            <>
              <Button
                type="button"
                size="lg"
                onClick={handlePayWithCard}
                disabled={busy}
                className="h-12 w-full text-sm font-extrabold"
              >
                {payState === "redirecting" ? (
                  <>
                    <Loader2 className="animate-spin" />
                    Redirecting to secure payment...
                  </>
                ) : (
                  <>
                    <CreditCard />
                    {checkoutAmountLabel ? `Pay ${checkoutAmountLabel} and confirm` : "Pay and confirm booking"}
                  </>
                )}
              </Button>
              {payState === "error" ? (
                <Alert variant="destructive">
                  <AlertCircle />
                  <AlertTitle>Payment could not start</AlertTitle>
                  <AlertDescription>
                    Please try again, or send a request below and pay later.
                  </AlertDescription>
                </Alert>
              ) : null}
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Lock aria-hidden="true" className="size-3.5" />
                Secure payment via Stripe. Fly Time never stores card details.
              </p>
              <div className="flex w-full items-center gap-3 py-1">
                <span className="h-px flex-1 bg-border" />
                <span className="text-xs font-semibold text-muted-foreground">or</span>
                <span className="h-px flex-1 bg-border" />
              </div>
            </>
          ) : null}

          <Button
            type="submit"
            size="lg"
            variant={stripeSessionPath ? "outline" : "default"}
            disabled={busy}
            className="h-12 w-full text-sm font-extrabold"
          >
            {formState === "submitting" ? (
              <>
                <Loader2 className="animate-spin" />
                Sending...
              </>
            ) : (
              <>
                <Send />
                {stripeSessionPath ? "Send request and pay later" : "Send booking request"}
              </>
            )}
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            No payment is taken with a request. We confirm availability and price with you first.
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}

function Legend({ step, title }: { step: number; title: string }) {
  return (
    <FieldLegend className="flex items-center gap-2.5 !text-base font-bold">
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-xs font-black text-primary-foreground">
        {step}
      </span>
      {title}
    </FieldLegend>
  );
}

function FormField({
  id,
  label,
  required,
  compact,
  error,
  description,
  className,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  /** Visually hide the label (it stays available to screen readers). */
  compact?: boolean;
  error?: string;
  description?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Field data-invalid={Boolean(error)} className={cn("gap-2", className)}>
      <FieldLabel htmlFor={id} className={cn("font-semibold", compact && "sr-only")}>
        {label}
        {required ? (
          <span aria-hidden="true" className="text-primary">
            *
          </span>
        ) : null}
      </FieldLabel>
      {children}
      {error ? (
        <FieldError>{error}</FieldError>
      ) : description ? (
        <FieldDescription className="text-xs">{description}</FieldDescription>
      ) : null}
    </Field>
  );
}

function IconInput({
  id,
  icon: Icon,
  value,
  onChange,
  invalid,
  type = "text",
  ...rest
}: {
  id: string;
  icon?: LucideIcon;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  type?: string;
  autoComplete?: string;
  maxLength?: number;
  placeholder?: string;
}) {
  return (
    <InputGroup className="h-11 bg-background/60">
      {Icon ? (
        <InputGroupAddon>
          <Icon aria-hidden="true" />
        </InputGroupAddon>
      ) : null}
      <InputGroupInput
        id={id}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={invalid}
        {...rest}
      />
    </InputGroup>
  );
}
