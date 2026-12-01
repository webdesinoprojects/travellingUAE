import "server-only";

import { logServerError } from "@/server/http/response";
import { rateHawkRequest } from "@/server/providers/ratehawk/client";
import { getSupabaseAdminClient } from "@/server/supabase/client";

// Same mapper the static dump sync uses, so on-demand rows are identical to
// rows written by `npm run sync:ratehawk:*` (sanitized images, room groups,
// amenities, policies, description). Plain JS module shared with scripts/.
import { mapHotel } from "../../../scripts/ratehawk-static-content-mapping.mjs";

/**
 * On-demand static content for a single hotel.
 *
 * Most rows in provider_hotel_content were written by the first full dump
 * import, which stored only name/address/one image (no gallery, no room groups,
 * no description). Those "basic" rows give the hotel page no room photos. When
 * a guest opens such a hotel, fetch its full content from ETG `hotel/info`
 * (allowed on our key, 30 req/min) and upsert it, so this and every later view
 * has photos. The bulk path for whole markets is `sync-rich-batch --countries`.
 *
 * Never throws: the hotel page must render even if ETG or the DB fails.
 */

const HOTEL_INFO_PATH = "/api/b2b/v3/hotel/info/";
const HOTEL_INFO_TIMEOUT_MS = 8_000;
/** Stay well under ETG's 30/min hotel/info budget (per server instance). */
const MAX_FETCHES_PER_MINUTE = 20;
/** Don't re-ask ETG for a hotel that came back without usable content. */
const NEGATIVE_CACHE_MS = 6 * 60 * 60 * 1000;
const MAX_NEGATIVE_CACHE_ENTRIES = 2_000;

const recentFetches: number[] = [];
const negativeCache = new Map<string, number>();
const inflight = new Map<string, Promise<boolean>>();

/**
 * Ensure the hotel has full static content stored locally. Resolves true when
 * it fetched and stored new content (caller should re-read), false otherwise.
 */
export async function ensureHotelRichContent(input: {
  providerId: string;
  hotelId: string;
  language: string;
  signal?: AbortSignal;
}): Promise<boolean> {
  const hotelId = input.hotelId.trim();
  if (!hotelId) return false;

  const key = `${input.providerId}:${input.language}:${hotelId}`;
  const pending = inflight.get(key);
  if (pending) return pending;

  const task = refresh({ ...input, hotelId }, key).finally(() => inflight.delete(key));
  inflight.set(key, task);
  return task;
}

async function refresh(
  input: { providerId: string; hotelId: string; language: string; signal?: AbortSignal },
  key: string,
): Promise<boolean> {
  try {
    const blockedUntil = negativeCache.get(key);
    if (blockedUntil && blockedUntil > Date.now()) return false;

    const existing = await getSupabaseAdminClient()
      .from("provider_hotel_content")
      .select("hotel_id,room_groups,image_urls,description")
      .eq("provider_id", input.providerId)
      .eq("language", input.language)
      .eq("hotel_id", input.hotelId)
      .maybeSingle();
    if (existing.error) throw existing.error;

    const row = existing.data as Record<string, unknown> | null;
    if (row && !isBasicContentRow(row)) return false;
    if (!takeFetchSlot()) return false;

    const body = /^\d+$/.test(input.hotelId)
      ? { hid: Number(input.hotelId), language: input.language }
      : { id: input.hotelId, language: input.language };

    const response = await rateHawkRequest<unknown>(HOTEL_INFO_PATH, {
      method: "POST",
      body,
      timeoutMs: HOTEL_INFO_TIMEOUT_MS,
      idempotent: true,
      maxAttempts: 1,
      signal: input.signal,
    });

    const mapped = mapHotel(response.data, input.providerId, input.language) as
      | (Record<string, unknown> & { hotel_id: string; hid: number | null })
      | null;

    const matchesRequest =
      mapped &&
      (mapped.hotel_id === input.hotelId || String(mapped.hid ?? "") === input.hotelId);
    if (!mapped || !matchesRequest || isBasicContentRow(mapped)) {
      rememberNegative(key);
      return false;
    }

    // Keep the stored key equal to the one the search flow uses.
    const toStore = { ...mapped, hotel_id: input.hotelId };
    const upserted = await getSupabaseAdminClient()
      .from("provider_hotel_content")
      .upsert(toStore, { onConflict: "provider_id,hotel_id,language" });
    if (upserted.error) throw upserted.error;

    return true;
  } catch (error) {
    rememberNegative(key, 10 * 60 * 1000);
    logServerError("hotels.content_refresh", error);
    return false;
  }
}

/**
 * A "basic" row is what the first dump import wrote: no room groups, no
 * description and no gallery. Rich rows without room groups (hotels that
 * genuinely have none) still have a description or gallery and are left alone.
 */
export function isBasicContentRow(row: Record<string, unknown>): boolean {
  const hasRoomGroups = Array.isArray(row.room_groups) && row.room_groups.length > 0;
  const hasGallery = Array.isArray(row.image_urls) && row.image_urls.length > 0;
  const hasDescription = typeof row.description === "string" && row.description.trim() !== "";
  return !hasRoomGroups && !hasGallery && !hasDescription;
}

function takeFetchSlot(): boolean {
  const now = Date.now();
  while (recentFetches.length > 0 && now - recentFetches[0] > 60_000) recentFetches.shift();
  if (recentFetches.length >= MAX_FETCHES_PER_MINUTE) return false;
  recentFetches.push(now);
  return true;
}

function rememberNegative(key: string, ttlMs = NEGATIVE_CACHE_MS) {
  negativeCache.set(key, Date.now() + ttlMs);
  if (negativeCache.size > MAX_NEGATIVE_CACHE_ENTRIES) {
    const oldest = negativeCache.keys().next().value;
    if (oldest) negativeCache.delete(oldest);
  }
}
