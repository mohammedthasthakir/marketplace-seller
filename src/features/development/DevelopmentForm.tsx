import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { ZodError } from "zod";
import { Action, Field, Notice } from "../../screens/Entry";
import { Card } from "../../screens/operations/Workspace";

export function DevelopmentForm({ title, fields, save, children, localSave = true }: {
  title: string;
  fields: readonly (readonly [string, string, string?])[];
  save: (values: Record<string, string>) => unknown;
  children?: React.ReactNode;
  localSave?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [discard, setDiscard] = useState(false);
  const [status, setStatus] = useState<{ text: string; error: boolean }>();
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const form = useForm<Record<string, string>>({ defaultValues: Object.fromEntries(fields.map(([key, , value]) => [key, value ?? ""])) });
  const close = () => { form.reset(); setOpen(false); setDiscard(false); };
  return <Card title={title}>
    {open ? <>
      {fields.map(([key, label]) => <Field key={key} name={key} label={label} control={form.control} editable={!busy} />)}
      {children}
      {discard ? <>
        <Notice text="Discard these unsaved development entries?" />
        <Action label="Discard entries" onPress={close} secondary />
        <Action label="Keep editing" onPress={() => setDiscard(false)} />
      </> : <>
        <Action label={busy ? "Working…" : localSave ? "Save locally" : "Apply"} disabled={busy} onPress={form.handleSubmit(async (values) => {
          if (lock.current) return;
          lock.current = true; setBusy(true); setStatus(undefined);
          try { await save(values); close(); if (localSave) setStatus({ text: "Saved on this device. Nothing was sent to Partlane.", error: false }); }
          catch (error) {
            setStatus({ text: error instanceof ZodError ? error.issues.map((issue) => `${issue.path.join(".") || "Form"}: ${issue.message}`).join("\n") :
              error instanceof Error ? error.message : "The development record could not be saved.", error: true });
          } finally { lock.current = false; setBusy(false); }
        })} />
        <Action label="Cancel" disabled={busy} onPress={() => setDiscard(true)} secondary />
      </>}
    </> : <Action label={title} onPress={() => { setStatus(undefined); setOpen(true); }} />}
    {status && <Notice {...status} />}
  </Card>;
}
