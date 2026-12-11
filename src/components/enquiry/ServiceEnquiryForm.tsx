"use client";

import {
  AlertCircle,
  BadgeCheck,
  Briefcase,
  Car,
  CheckCircle2,
  Clock,
  Flag,
  Hash,
  Loader2,
  Mail,
  MapPin,
  Plane,
  Send,
  ShieldCheck,
  User,
  WalletCards,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";

import { DatePicker } from "@/components/forms/date-picker";
import { NumberStepper } from "@/components/forms/number-stepper";
import { PhoneInput } from "@/components/forms/phone-input";
import { useI18n } from "@/components/providers/LocaleProvider";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldContent,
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
import {
  ENQUIRY_HONEYPOT_FIELD,
  SERVICE_ENQUIRIES,
  displayValue,
  validateServiceEnquiry,
  type EnquiryFieldConfig,
  type EnquiryFieldErrors,
  type ServiceEnquiryKey,
} from "@/lib/service-enquiry";
import { cn } from "@/lib/utils";

type Status = "idle" | "submitting" | "success" | "error";

const GENERIC_ERROR =
  "We could not submit the enquiry right now. Please try again in a moment.";

const FIELD_ICONS: Record<string, LucideIcon> = {
  from: MapPin,
  to: MapPin,
  destination: MapPin,
  destinations: MapPin,
  departureCity: MapPin,
  pickupLocation: MapPin,
  dropoffLocation: MapPin,
  airport: Plane,
  region: MapPin,
  flightNumber: Hash,
  carType: Car,
  luggage: Briefcase,
  budget: WalletCards,
};

export function ServiceEnquiryForm({
  service,
  initialValues,
}: {
  service: ServiceEnquiryKey;
  initialValues: Record<string, string>;
}) {
  const { t, isArabic } = useI18n();
  const config = SERVICE_ENQUIRIES[service];
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<EnquiryFieldErrors>({});
  const [status, setStatus] = useState<Status>("idle");
  const [statusMessage, setStatusMessage] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const startedAtRef = useRef(0);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    startedAtRef.current = Date.now();
  }, []);

  // For "end" dates (return, cover end...), don't offer days before the start.
  const minDateFor = useMemo(() => {
    const map = new Map<string, string>();
    for (const rule of config.rules ?? []) {
      if (rule.type === "dateOrder") map.set(rule.end, rule.start);
    }
    return map;
  }, [config.rules]);

  // Fields that become required based on another answer (e.g. return date
  // for a round trip), so the label shows the right state.
  const conditionallyRequired = new Set(
    (config.rules ?? [])
      .filter(
        (rule) =>
          rule.type === "requiredIf" && values[rule.when.field] === rule.when.equals,
      )
      .map((rule) => (rule.type === "requiredIf" ? rule.field : "")),
  );

  const requiredKeys = useMemo(
    () => [
      ...config.fields.filter((field) => field.required).map((field) => field.key),
      "fullName",
      "email",
      "phoneNumber",
      "consent",
    ],
    [config.fields],
  );
  const completed = requiredKeys.filter((key) => values[key]?.trim()).length;
  const progress = Math.round((completed / requiredKeys.length) * 100);
  const errorCount = Object.keys(errors).length;

  function update(key: string, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  function focusFirstError(fieldErrors: EnquiryFieldErrors) {
    const first = Object.keys(fieldErrors)[0];
    if (!first) return;
    const element = formRef.current?.querySelector<HTMLElement>(`#enq-${CSS.escape(first)}`);
    element?.focus();
    element?.scrollIntoView({ block: "center", behavior: "smooth" });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (status === "submitting") return;

    const validation = validateServiceEnquiry(service, values);

    if (!validation.ok) {
      setErrors(validation.errors);
      setStatus("error");
      setStatusMessage("");
      focusFirstError(validation.errors);
      return;
    }

    setErrors({});
    setStatus("submitting");
    setStatusMessage("");

    try {
      const response = await fetch("/api/public/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          consent: values.consent === "yes",
          service,
          startedAt: startedAtRef.current,
          [ENQUIRY_HONEYPOT_FIELD]: honeypot,
        }),
      });
      const payload = (await response.json().catch(() => null)) as {
        message?: string;
        errors?: EnquiryFieldErrors;
      } | null;

      if (response.status === 422 && payload?.errors) {
        setErrors(payload.errors);
        setStatus("error");
        focusFirstError(payload.errors);
        return;
      }

      if (!response.ok) {
        setStatus("error");
        setStatusMessage(
          response.status === 429 && payload?.message ? payload.message : GENERIC_ERROR,
        );
        return;
      }

      setStatus("success");
      setStatusMessage(payload?.message ?? "Your enquiry has been received.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setStatus("error");
      setStatusMessage(GENERIC_ERROR);
    }
  }

  if (status === "success") {
    return (
      <EnquirySuccess
        serviceLabel={config.label}
        message={statusMessage}
        email={values.email}
        summary={config.fields
          .filter((field) => values[field.key]?.trim())
          .map((field) => ({ label: field.label, value: displayValue(field, values[field.key]) }))}
        onReset={() => {
          setValues(initialValues);
          setStatus("idle");
          startedAtRef.current = Date.now();
        }}
      />
    );
  }

  return (
    <Card className="gap-0 overflow-hidden border-border bg-card/95 py-0 shadow-[0_16px_42px_rgb(7_23_57/0.08)] backdrop-blur dark:shadow-[0_18px_48px_rgb(0_0_0/0.32)]">
      <CardHeader className="gap-3 border-b border-border bg-muted/50 px-5 py-5 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <Badge variant="secondary" className="rounded-full px-2.5 font-bold">
            {t(config.label)}
          </Badge>
          <span className="text-xs font-semibold text-muted-foreground">
            {isArabic ? `${progress}% مكتمل` : `${progress}% complete`}
          </span>
        </div>
        <div
          className="h-1.5 w-full overflow-hidden rounded-full bg-border"
          role="progressbar"
          aria-label="Form completion"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
        <CardTitle className="font-serif text-2xl">{t(config.title)}</CardTitle>
        <CardDescription>
          {isArabic ? (
            <>
              يستغرق دقيقة واحدة. الحقول المميزة بـ <span className="text-primary">*</span> مطلوبة.
            </>
          ) : (
            <>
              Takes about a minute. Fields marked <span className="text-primary">*</span> are required.
            </>
          )}
        </CardDescription>
      </CardHeader>

      <form ref={formRef} onSubmit={handleSubmit} noValidate>
        <CardContent className="px-5 py-6 sm:px-6">
          {status === "error" && errorCount > 0 ? (
            <Alert variant="destructive" className="mb-6">
              <AlertCircle />
              <AlertTitle>
                {isArabic
                  ? errorCount === 1
                    ? "حقل واحد يحتاج للمراجعة"
                    : `${errorCount} حقول تحتاج للمراجعة`
                  : errorCount === 1
                    ? "1 field needs attention"
                    : `${errorCount} fields need attention`}
              </AlertTitle>
              <AlertDescription>{t("Check the highlighted fields below and try again.")}</AlertDescription>
            </Alert>
          ) : null}

          <FieldGroup>
            <FieldSet>
              <SectionLegend step={1} title={t("Trip details")} />
              <FieldDescription className="-mt-1">
                {t("The more you tell us, the more accurate your quote.")}
              </FieldDescription>
              <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
                {config.fields.map((field) => (
                  <DynamicField
                    key={field.key}
                    field={field}
                    value={values[field.key] ?? ""}
                    error={errors[field.key]}
                    required={field.required || conditionallyRequired.has(field.key)}
                    minDate={minDateFor.has(field.key) ? values[minDateFor.get(field.key)!] : undefined}
                    onChange={(value) => update(field.key, value)}
                  />
                ))}
              </div>
            </FieldSet>

            <FieldSeparator />

            <FieldSet>
              <SectionLegend step={2} title={t("Your contact details")} />
              <FieldDescription className="-mt-1">
                {t("We reply by WhatsApp or email, usually within a few hours.")}
              </FieldDescription>
              <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
                <FormField
                  id="enq-fullName"
                  label={t("Full name")}
                  required
                  error={errors.fullName}
                  description={t("As it appears on your passport.")}
                  className="sm:col-span-2"
                >
                  <IconInput
                    id="enq-fullName"
                    icon={User}
                    value={values.fullName}
                    onChange={(value) => update("fullName", value)}
                    autoComplete="name"
                    maxLength={120}
                    placeholder={isArabic ? "مثال: سارة المنصوري" : "e.g. Aisha Khan"}
                    invalid={Boolean(errors.fullName)}
                  />
                </FormField>
                <FormField id="enq-email" label={t("Email")} required error={errors.email}>
                  <IconInput
                    id="enq-email"
                    icon={Mail}
                    type="email"
                    value={values.email}
                    onChange={(value) => update("email", value)}
                    autoComplete="email"
                    maxLength={180}
                    placeholder="name@example.com"
                    invalid={Boolean(errors.email)}
                  />
                </FormField>
                <FormField
                  id="enq-phoneNumber"
                  label={t("Phone / WhatsApp")}
                  required
                  error={errors.phoneCode ?? errors.phoneNumber}
                >
                  <PhoneInput
                    id="enq-phoneNumber"
                    code={values.phoneCode}
                    number={values.phoneNumber}
                    onCodeChange={(value) => update("phoneCode", value)}
                    onNumberChange={(value) => update("phoneNumber", value)}
                    invalid={Boolean(errors.phoneCode ?? errors.phoneNumber)}
                  />
                </FormField>
                <FormField
                  id="enq-nationality"
                  label={t("Nationality")}
                  error={errors.nationality}
                  description={t("Optional. Helps us check visa and fare rules.")}
                  className="sm:col-span-2"
                >
                  <IconInput
                    id="enq-nationality"
                    icon={Flag}
                    value={values.nationality}
                    onChange={(value) => update("nationality", value)}
                    maxLength={80}
                    placeholder={isArabic ? "مثال: إماراتية، سعودية، بريطانية" : "e.g. Indian, Emirati, British"}
                    invalid={Boolean(errors.nationality)}
                  />
                </FormField>
              </div>
            </FieldSet>

            {/* Honeypot: hidden from people and assistive tech, bots tend to fill it. */}
            <div aria-hidden="true" className="absolute -left-2499.75 h-px w-px overflow-hidden">
              <label>
                Website
                <input
                  tabIndex={-1}
                  autoComplete="off"
                  name={ENQUIRY_HONEYPOT_FIELD}
                  value={honeypot}
                  onChange={(event) => setHoneypot(event.target.value)}
                />
              </label>
            </div>

            <Field
              orientation="horizontal"
              data-invalid={Boolean(errors.consent)}
              className="rounded-lg border border-border bg-muted/40 p-4"
            >
              <Checkbox
                id="enq-consent"
                checked={values.consent === "yes"}
                onCheckedChange={(checked) => update("consent", checked === true ? "yes" : "")}
                aria-invalid={Boolean(errors.consent)}
              />
              <FieldContent>
                <FieldLabel htmlFor="enq-consent" className="font-semibold leading-snug">
                  {t("Fly Time may contact me about this enquiry")}
                </FieldLabel>
                <FieldDescription>
                  {t("By phone, WhatsApp or email. We never share your details.")}
                </FieldDescription>
                {errors.consent ? <FieldError>{errors.consent}</FieldError> : null}
              </FieldContent>
            </Field>
          </FieldGroup>

          {statusMessage && status === "error" ? (
            <Alert variant="destructive" className="mt-6" aria-live="polite">
              <AlertCircle />
              <AlertTitle>{t("Not sent")}</AlertTitle>
              <AlertDescription>{statusMessage}</AlertDescription>
            </Alert>
          ) : null}
        </CardContent>

        <CardFooter className="flex-col gap-4 border-t border-border bg-muted/30 px-5 py-5 sm:px-6">
          <Button
            type="submit"
            size="lg"
            disabled={status === "submitting"}
            className="h-12 w-full text-sm font-extrabold"
          >
            {status === "submitting" ? (
              <>
                <Loader2 className="animate-spin" />
                {t("Sending your enquiry...")}
              </>
            ) : (
              <>
                <Send />
                {t("Send enquiry")}
              </>
            )}
          </Button>
          <ul className="grid w-full gap-2 text-xs font-medium text-muted-foreground sm:grid-cols-3">
            <TrustItem icon={WalletCards}>{t("No payment now")}</TrustItem>
            <TrustItem icon={Clock}>{t("Reply within hours")}</TrustItem>
            <TrustItem icon={ShieldCheck}>{t("Details kept private")}</TrustItem>
          </ul>
        </CardFooter>
      </form>
    </Card>
  );
}

function SectionLegend({ step, title }: { step: number; title: string }) {
  return (
    <FieldLegend className="flex items-center gap-2.5 !text-base font-bold">
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-xs font-black text-primary-foreground">
        {step}
      </span>
      {title}
    </FieldLegend>
  );
}

function TrustItem({ icon: Icon, children }: { icon: LucideIcon; children: React.ReactNode }) {
  return (
    <li className="flex items-center justify-center gap-1.5">
      <Icon aria-hidden="true" className="size-3.5 text-primary" />
      {children}
    </li>
  );
}

function FormField({
  id,
  label,
  required,
  error,
  description,
  className,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  description?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const { t } = useI18n();

  return (
    <Field data-invalid={Boolean(error)} className={cn("gap-2", className)}>
      <FieldLabel htmlFor={id} className="font-semibold">
        {label}
        {required ? (
          <span aria-hidden="true" className="text-primary">
            *
          </span>
        ) : (
          <span className="font-normal text-muted-foreground">{t("(optional)")}</span>
        )}
      </FieldLabel>
      {children}
      {error ? (
        <FieldError id={`${id}-error`}>{error}</FieldError>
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
        aria-describedby={invalid ? `${id}-error` : undefined}
        {...rest}
      />
    </InputGroup>
  );
}

function DynamicField({
  field,
  value,
  error,
  required,
  minDate,
  onChange,
}: {
  field: EnquiryFieldConfig;
  value: string;
  error?: string;
  required?: boolean;
  minDate?: string;
  onChange: (value: string) => void;
}) {
  const { t, isArabic } = useI18n();
  const id = `enq-${field.key}`;
  const invalid = Boolean(error);
  const describedBy = invalid ? `${id}-error` : undefined;
  const fieldLabel =
    field.key === "from" && field.label === "From"
      ? isArabic
        ? "من"
        : "From"
      : t(field.label);
  const fieldPlaceholder = field.placeholder ? t(field.placeholder) : undefined;
  let control: React.ReactNode;

  switch (field.type) {
    case "select":
      control = (
        <Select value={value || undefined} onValueChange={onChange}>
          <SelectTrigger
            id={id}
            aria-invalid={invalid}
            aria-describedby={describedBy}
            className="!h-11 w-full bg-background/60"
          >
            <SelectValue placeholder={t("Select an option")} />
          </SelectTrigger>
          <SelectContent>
            {field.options?.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {t(option.label)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
      break;
    case "textarea":
      control = (
        <div className="relative">
          <Textarea
            id={id}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            maxLength={field.maxLength}
            placeholder={fieldPlaceholder}
            aria-invalid={invalid}
            aria-describedby={describedBy}
            className="min-h-28 resize-y bg-background/60 pb-6"
          />
          {field.maxLength ? (
            <span className="pointer-events-none absolute bottom-2 right-3 text-[11px] tabular-nums text-muted-foreground">
              {value.length}/{field.maxLength}
            </span>
          ) : null}
        </div>
      );
      break;
    case "number":
      control = (
        <NumberStepper
          id={id}
          value={value}
          onChange={onChange}
          min={field.min}
          max={field.max}
          label={fieldLabel}
          invalid={invalid}
          describedBy={describedBy}
        />
      );
      break;
    case "date":
      control = (
        <DatePicker
          id={id}
          value={value}
          onChange={onChange}
          notPast={field.notPast}
          minDate={minDate}
          invalid={invalid}
          describedBy={describedBy}
        />
      );
      break;
    case "time":
      control = (
        <IconInput id={id} icon={Clock} type="time" value={value} onChange={onChange} invalid={invalid} />
      );
      break;
    default:
      control = (
        <IconInput
          id={id}
          icon={FIELD_ICONS[field.key]}
          value={value}
          onChange={onChange}
          maxLength={field.maxLength}
          placeholder={fieldPlaceholder}
          invalid={invalid}
        />
      );
  }

  return (
    <FormField
      id={id}
      label={fieldLabel}
      required={required}
      error={error}
      className={field.wide ? "sm:col-span-2" : undefined}
    >
      {control}
    </FormField>
  );
}

function EnquirySuccess({
  serviceLabel,
  message,
  email,
  summary,
  onReset,
}: {
  serviceLabel: string;
  message: string;
  email: string;
  summary: Array<{ label: string; value: string }>;
  onReset: () => void;
}) {
  const { t, isArabic } = useI18n();
  const localizedService = t(serviceLabel);

  return (
    <Card role="status" className="overflow-hidden border-border bg-card/95 py-0 shadow-[0_16px_42px_rgb(7_23_57/0.08)]">
      <CardHeader className="items-center gap-3 border-b border-border bg-muted/50 px-6 py-8 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-emerald-500/12 text-emerald-600 dark:text-emerald-300">
          <CheckCircle2 aria-hidden="true" className="size-8" />
        </span>
        <CardTitle className="font-serif text-2xl">{t("Enquiry received")}</CardTitle>
        <CardDescription className="mx-auto max-w-sm">
          {isArabic
            ? "شكراً لك، تم استلام استفسارك. سيتواصل معك فريقنا قريباً."
            : message}
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-6 px-6 py-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">
            {t("What happens next")}
          </p>
          <ol className="mt-3 grid gap-3 text-sm">
            {(isArabic
              ? [
                  `سيراجع أخصائي ${localizedService} طلبك.`,
                  `نرسل لك الخيارات عبر ${email || "البريد الإلكتروني"} أو واتساب خلال ساعات قليلة.`,
                  "تؤكد الخيار المناسب لك. لا يتم حجز أي شيء قبل موافقتك.",
                ]
              : [
                  `A ${serviceLabel.toLowerCase()} specialist reviews your request.`,
                  `We send options to ${email || "you"} or WhatsApp, usually within a few hours.`,
                  "You confirm the option you like. Nothing is booked until then.",
                ]
            ).map((step, index) => (
              <li key={step} className="flex gap-3">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary text-[11px] font-black text-primary-foreground">
                  {index + 1}
                </span>
                <span className="pt-0.5">{step}</span>
              </li>
            ))}
          </ol>
        </div>
        {summary.length > 0 ? (
          <div className="rounded-lg border border-border bg-muted/40 p-4">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">
              <BadgeCheck aria-hidden="true" className="size-3.5" />
              {t("Your request")}
            </p>
            <dl className="mt-3 grid gap-x-4 gap-y-2 text-sm sm:grid-cols-2">
              {summary.map((item) => (
                <div key={item.label} className="min-w-0">
                  <dt className="text-xs text-muted-foreground">{t(item.label)}</dt>
                  <dd className="truncate font-semibold" title={item.value}>
                    {t(item.value)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ) : null}
      </CardContent>
      <CardFooter className="gap-3 border-t border-border px-6 py-5">
        <Button asChild className="flex-1">
          <Link href="/">{t("Back to home")}</Link>
        </Button>
        <Button variant="outline" className="flex-1" onClick={onReset}>
          {t("Send another")}
        </Button>
      </CardFooter>
    </Card>
  );
}
