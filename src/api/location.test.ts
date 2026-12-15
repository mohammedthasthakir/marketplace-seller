import { beforeEach, expect, it, jest } from "@jest/globals";
import { api } from "../auth";
import { ApiError } from "./client";
import { autocompletePlaces, getPlaceDetails, reverseGeocode } from "./location";

jest.mock("../auth", () => ({ api: { write: jest.fn() } }));

beforeEach(() => jest.mocked(api.write).mockReset());

it("uses authenticated location contracts and discards Google coordinates", async () => {
  const place = { placeId: "place-1", address: { streetNumber: null, route: null, locality: null,
    city: "Chennai", state: null, postalCode: null, countryCode: "IN" },
  coordinates: { source: "GOOGLE", persist: false, latitude: 12, longitude: 13 },
  partial: true, missingComponents: ["route"], attribution: "Google Maps" };
  jest.mocked(api.write)
    .mockResolvedValueOnce({ predictions: [{ placeId: "place-1", text: "Chennai" }], attribution: "Google Maps" })
    .mockResolvedValueOnce(place)
    .mockResolvedValueOnce({ results: [place], attribution: "Google Maps" });
  await autocompletePlaces(" Chennai ");
  const details = await getPlaceDetails("place-1");
  await reverseGeocode(12, 13);
  expect(details.coordinates).toEqual({ source: "GOOGLE", persist: false });
  expect(api.write).toHaveBeenNthCalledWith(1, "/seller-applications/me/location/autocomplete", "POST", "customer", { text: "Chennai" }, undefined);
  expect(api.write).toHaveBeenNthCalledWith(2, "/seller-applications/me/location/details", "POST", "customer", { placeId: "place-1" }, undefined);
  expect(api.write).toHaveBeenNthCalledWith(3, "/seller-applications/me/location/reverse-geocode", "POST", "customer", { latitude: 12, longitude: 13 }, undefined);
});

it("surfaces provider errors and rejects invalid input without making a request", async () => {
  jest.mocked(api.write).mockRejectedValueOnce(new ApiError("Google location search is not configured"));
  await expect(autocompletePlaces("Chennai")).rejects.toThrow("not configured");
  await expect(reverseGeocode(91, 13)).rejects.toThrow();
  await expect(getPlaceDetails("../unsafe")).rejects.toThrow();
  expect(api.write).toHaveBeenCalledTimes(1);
});
