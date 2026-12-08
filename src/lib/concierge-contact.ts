/**
 * Fly Time's direct concierge desk. Used by the header, homepage, footer and
 * the floating WhatsApp button. Pure module (safe for client components).
 */
export const CONCIERGE_PHONE_DISPLAY = "+971 50 252 1417";
export const CONCIERGE_PHONE_TEL = "+971502521417";
export const CONCIERGE_WHATSAPP_NUMBER = "971502521417";
export const CONCIERGE_EMAIL = "sales@flytime.ae";
export const CONCIERGE_LOCATION = "Dubai, United Arab Emirates";

const DEFAULT_WHATSAPP_MESSAGE =
  "Hello Fly Time, I would like to enquire about your travel and concierge services.";

/** wa.me link with a prefilled message. */
export function conciergeWhatsAppHref(message: string = DEFAULT_WHATSAPP_MESSAGE) {
  return `https://wa.me/${CONCIERGE_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
