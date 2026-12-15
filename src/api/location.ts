import { z } from "zod";
import { api } from "../auth";
import { decode } from "./client";

const placeId = z.string().regex(/^[A-Za-z0-9_-]{1,255}$/);
const location = z.object({
  placeId,
  address: z.object({
    streetNumber: z.string().nullable(), route: z.string().nullable(), locality: z.string().nullable(),
    city: z.string().nullable(), state: z.string().nullable(), postalCode: z.string().nullable(), countryCode: z.string().nullable(),
  }),
  coordinates: z.object({ source: z.literal("GOOGLE"), persist: z.literal(false) }).nullable(),
  partial: z.boolean(),
  missingComponents: z.array(z.string()),
  attribution: z.literal("Google Maps"),
});
const root = "/seller-applications/me/location";

export async function autocompletePlaces(text: string, signal?: AbortSignal) {
  const body = { text: z.string().trim().min(2).max(200).parse(text) };
  return decode(await api.write(`${root}/autocomplete`, "POST", "customer", body, signal),
    z.object({ predictions: z.array(z.object({ placeId, text: z.string().min(1) })).max(20), attribution: z.literal("Google Maps") }));
}
export async function getPlaceDetails(id: string, signal?: AbortSignal) {
  return decode(await api.write(`${root}/details`, "POST", "customer", { placeId: placeId.parse(id) }, signal), location);
}
export async function reverseGeocode(latitude: number, longitude: number, signal?: AbortSignal) {
  const body = { latitude: z.number().finite().min(-90).max(90).parse(latitude),
    longitude: z.number().finite().min(-180).max(180).parse(longitude) };
  return decode(await api.write(`${root}/reverse-geocode`, "POST", "customer", body, signal),
    z.object({ results: z.array(location).max(50), attribution: z.literal("Google Maps") }));
}
