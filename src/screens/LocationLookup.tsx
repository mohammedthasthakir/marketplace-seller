import { useEffect, useRef, useState } from "react";
import { ZodError } from "zod";
import { autocompletePlaces, getPlaceDetails, reverseGeocode } from "../api/location";
import { Button, Copy, Input, Panel } from "../components/ui/demo";
import { ApiError } from "../api/client";
import { Notice } from "./Entry";

type Place = Awaited<ReturnType<typeof getPlaceDetails>>;
export function LocationLookup({ selected, select }: { selected?: string; select: (id?: string) => void }) {
  const [text, setText] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [predictions, setPredictions] = useState<{ placeId: string; text: string }[]>([]);
  const [places, setPlaces] = useState<Place[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);

  async function run(task: (signal: AbortSignal) => Promise<void>) {
    if (controller.current) return;
    const request = new AbortController();
    controller.current = request;
    setBusy(true);
    setError("");
    setSearched(false);
    setPredictions([]);
    setPlaces([]);
    try { await task(request.signal); }
    catch (cause) {
      if (!request.signal.aborted) setError(cause instanceof ZodError
        ? "Enter a valid search or latitude and longitude."
        : cause instanceof ApiError && cause.status === 503
          ? "Google location search is unavailable or not configured. Enter your address manually."
          : cause instanceof ApiError ? cause.message : "Location search is unavailable. You can enter the address manually.");
    } finally {
      if (controller.current === request) {
        controller.current = null;
        if (!request.signal.aborted) setBusy(false);
      }
    }
  }

  return <Panel title="Optional Google location search">
    <Copy>Google Maps results are temporary. Review and enter your address below; Google coordinates are not saved.</Copy>
    <Input label="Search for a place" value={text} onChangeText={setText} editable={!busy} maxLength={200} />
    <Button label="Search places" disabled={busy || text.trim().length < 2} onPress={() => void run(async (signal) => {
      const result = await autocompletePlaces(text, signal);
      setPlaces([]);
      setPredictions(result.predictions);
      setSearched(true);
    })} />
    {predictions.map((item) => <Button key={item.placeId} label={item.text} disabled={busy} onPress={() => void run(async (signal) => {
      const result = await getPlaceDetails(item.placeId, signal);
      setPredictions([]);
      setPlaces([result]);
    })} />)}
    <Input label="Latitude for reverse search" value={latitude} onChangeText={setLatitude} editable={!busy} />
    <Input label="Longitude for reverse search" value={longitude} onChangeText={setLongitude} editable={!busy} />
    <Button label="Find address for coordinates" disabled={busy || !latitude.trim() || !longitude.trim()} onPress={() => void run(async (signal) => {
      const result = await reverseGeocode(Number(latitude), Number(longitude), signal);
      setPredictions([]);
      setPlaces(result.results);
      setSearched(true);
    })} />
    {places.map((place) => <Panel key={place.placeId}>
      <Copy>{Object.values(place.address).filter(Boolean).join(", ") || "Address unavailable; enter it manually."}</Copy>
      {place.partial ? <Copy>Some address details are missing. Review and complete them manually.</Copy> : null}
      <Button label="Use this Google place" disabled={busy || !place.coordinates} onPress={() => { select(place.placeId); setPlaces([]); setPredictions([]); setSearched(false); }} />
      {!place.coordinates ? <Copy>This place has no usable coordinates.</Copy> : null}
    </Panel>)}
    {searched && !predictions.length && !places.length ? <Copy>No places found. Try another search or enter the location manually.</Copy> : null}
    {selected ? <><Copy>Google place selected. Review and complete the address below.</Copy>
      <Button label="Clear selected Google place" onPress={() => select(undefined)} /></> : null}
    {error ? <Notice text={error} error /> : null}
    <Copy>Powered by Google Maps</Copy>
  </Panel>;
}
