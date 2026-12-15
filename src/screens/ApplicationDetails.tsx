import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { applicationSchema, createApplication, createApplicationDto, gstDeclaration, legalType, saveBusinessDetails, saveGst } from "../api/application";
import { Action, Field, Notice, useRequest } from "./Entry";

type Application = z.infer<typeof applicationSchema>;
const fields = [
  ["businessName", "Business name"], ["displayName", "Display name (optional)"],
  ["legalBusinessName", "Legal business name (optional)"], ["businessEmail", "Business email (optional)"],
  ["businessPhone", "Business phone (optional)"], ["websiteUrl", "Website (optional)"],
] as const;

export function BusinessDetailsForm({ application, refresh, stale }: { application?: Application; refresh: () => Promise<unknown>; stale: boolean }) {
  const form = useForm({ defaultValues: Object.fromEntries(fields.map(([key]) => [key, application?.[key] ?? ""])) as Record<typeof fields[number][0], string> });
  const [type, setType] = useState<z.infer<typeof legalType> | undefined>(application?.legalType ?? undefined);
  const [phase, setPhase] = useState<"edit" | "confirm" | "refresh">("edit");
  const [validation, setValidation] = useState("");
  const request = useRequest();
  const parse = (values: Record<string, string>) => createApplicationDto.safeParse({
    ...Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value.trim() || undefined])),
    legalType: type,
  });
  return <>
    {phase === "edit" ? <>
      {fields.map(([key, label]) => <Field key={key} name={key} label={label} control={form.control} indianPhone={key === "businessPhone"} keyboardType={key === "businessPhone" ? "phone-pad" : "default"} />)}
      <Notice text={`Legal type: ${type?.replaceAll("_", " ") ?? "Select one"}`} />
      {legalType.options.map((item) => <Action key={item} label={`${item.replaceAll("_", " ")}${type === item ? " (selected)" : ""}`} secondary={type !== item} onPress={() => setType(item)} />)}
      <Action label="Review business details" onPress={form.handleSubmit((values) => {
        const result = parse(values);
        if (!result.success) {
          setValidation(result.error.issues.map(({ path }) => `Check ${String(path[0])}.`).join(" "));
          return;
        }
        setValidation("");
        setPhase("confirm");
      })} />
    </> : phase === "confirm" ? <>
      <Notice text={`${application ? "Update" : "Create"} the draft for ${form.getValues("businessName").trim()} as ${type?.replaceAll("_", " ")}? This does not submit it for review.`} />
      <Action label={request.pending ? "Saving…" : "Save draft"} disabled={stale || request.pending || request.cooldown > 0} onPress={() => void request.run(async () => {
        const result = parse(form.getValues());
        if (!result.success) return;
        setPhase("refresh");
        try {
          await (application ? saveBusinessDetails(result.data) : createApplication(result.data));
        } finally { await refresh(); }
      })} />
      <Action label="Edit details" secondary disabled={request.pending} onPress={() => setPhase("edit")} />
    </> : <>
      <Notice text="Check the refreshed application before making another change." />
      <Action label="Return to editing" secondary disabled={stale || request.pending || request.cooldown > 0} onPress={() => setPhase("edit")} />
    </>}
    {validation ? <Notice text={validation} error /> : null}
    {request.error ? <Notice text={request.error} error /> : null}
  </>;
}

export function GstForm({ initial, refresh, stale }: { initial?: z.infer<typeof gstDeclaration> | null; refresh: () => Promise<unknown>; stale: boolean }) {
  const [choice, setValue] = useState<z.infer<typeof gstDeclaration>>();
  const value = choice ?? initial;
  const request = useRequest();
  return <>
    <Notice text={`GST declaration: ${value?.replaceAll("_", " ") ?? "Select one"}`} />
    {gstDeclaration.options.map((item) => <Action key={item} label={`${item.replaceAll("_", " ")}${item === value ? " (selected)" : ""}`} secondary={item !== value} disabled={request.pending} onPress={() => setValue(item)} />)}
    <Action label={request.pending ? "Saving…" : "Save GST declaration"} disabled={stale || !choice || request.pending || request.cooldown > 0} onPress={() => void request.run(async () => {
      if (!choice) return;
      setValue(undefined);
      try { await saveGst(choice); } finally { await refresh(); }
    })} />
    {request.error ? <Notice text={request.error} error /> : null}
  </>;
}
