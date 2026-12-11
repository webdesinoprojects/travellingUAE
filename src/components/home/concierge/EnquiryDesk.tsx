"use client";

import { useState } from "react";
import { ServiceEnquiryForm } from "@/components/enquiry/ServiceEnquiryForm";
import { useI18n } from "@/components/providers/LocaleProvider";
import { initialEnquiryValues, type ServiceEnquiryKey } from "@/lib/service-enquiry";
import { DESK_SERVICES } from "./content";

/**
 * Service picker in front of the shared enquiry form. Switching service
 * remounts the form with that service's fields; submission goes through the
 * same validator and `/api/public/enquiries` as the /enquire pages.
 */
export function EnquiryDesk() {
  const { t } = useI18n();
  const [service, setService] = useState<ServiceEnquiryKey>("flight");

  return (
    <div className="grid gap-5">
      <label className="grid gap-2">
        <span className="text-[0.68rem] font-medium uppercase tracking-[0.22em] text-foreground/70">
          {t("Service required")}
        </span>
        <select
          value={service}
          onChange={(event) => setService(event.target.value as ServiceEnquiryKey)}
          className="h-12 w-full border border-input bg-surface px-4 text-sm text-foreground outline-none transition focus:border-ring"
        >
          {DESK_SERVICES.map((item, index) => (
            <option key={item.key} value={item.key}>
              {String(index + 1).padStart(2, "0")}. {t(item.label)}
            </option>
          ))}
        </select>
      </label>
      <ServiceEnquiryForm
        key={service}
        service={service}
        initialValues={initialEnquiryValues(service)}
      />
    </div>
  );
}
