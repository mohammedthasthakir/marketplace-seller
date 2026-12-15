import { useRef, useState, type ReactNode } from "react";
import { ActivityIndicator, View } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { ZodError } from "zod";
import { ApiError } from "../../api/client";
import { refreshAfterWrite } from "../../api/liveOperations";
import { useAccess } from "../../auth";
import { Action, Field, Notice } from "../Entry";
import { Button, Card, Copy } from "./Workspace";

export function useLive<T>(key: readonly unknown[], load: (signal: AbortSignal) => Promise<T>, enabled = true) {
  const seller = useAccess((state) => state.sellerId);
  return useQuery({ queryKey: ["seller", seller, ...key], queryFn: ({ signal }) => load(signal), enabled: Boolean(seller) && enabled });
}
export function errorText(error: unknown) {
  if (error instanceof ZodError) return error.issues.map((issue) => `${issue.path.join(".") || "Form"}: ${issue.message}`).join("\n");
  if (error instanceof ApiError) return error.status === 403 ? "Your seller role does not have permission for this operation." :
    `${error.message}${error.requestId ? ` Request ID: ${error.requestId}` : ""}`;
  return "The operation could not be completed.";
}
export function Result<T>({ query, children }: { query: ReturnType<typeof useLive<T>>; children: (value: T) => ReactNode }) {
  if (query.isError) return <><Notice text={errorText(query.error)} error /><Button label="Retry" action={() => void query.refetch()} /></>;
  if (query.isPending) return <ActivityIndicator color="#1157bf" accessibilityLabel="Loading records" />;
  return <>{children(query.data)}</>;
}
export function Records<T>({ rows, children, empty = "No records returned." }: { rows: T[]; children: (row: T) => ReactNode; empty?: string }) {
  return rows.length ? <>{rows.map(children)}</> : <Copy>{empty}</Copy>;
}
export function Pages({ page, total, select }: { page: number; total: number; select: (n: number) => void }) {
  return <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
    {page > 1 && <Button label="Previous page" action={() => select(page - 1)} />}
    {total > 0 && <Copy>Page {page} of {total}</Copy>}
    {page < total && <Button label="Next page" action={() => select(page + 1)} />}
  </View>;
}
export function useSave() {
  const seller = useAccess((state) => state.sellerId);
  const client = useQueryClient();
  const lock = useRef(false);
  const pendingTask = useRef<() => Promise<unknown>>(undefined);
  const mutation = useMutation({
    retry: false,
    mutationFn: async () => {
      if (!seller || useAccess.getState().sellerId !== seller) throw new ApiError("Your seller session changed.");
      return refreshAfterWrite(client, seller, () => pendingTask.current!(), () => useAccess.getState().sellerId === seller);
    },
  });
  return {
    busy: mutation.isPending, notice: mutation.isError ? errorText(mutation.error) : mutation.isSuccess && mutation.data !== false ? "Completed." : undefined,
    error: mutation.isError,
    run: (task: () => Promise<unknown>, done?: () => void) => {
      if (lock.current) return;
      lock.current = true;
      pendingTask.current = task;
      void mutation.mutateAsync().then(done).catch(() => {}).finally(() => { pendingTask.current = undefined; lock.current = false; });
    },
  };
}
export function Confirm({ label, task, done }: { label: string; task: () => Promise<unknown>; done?: () => void }) {
  const [confirm, setConfirm] = useState(false);
  const save = useSave();
  return <View style={{ gap: 8 }}>
    {confirm ? <>
      <Copy>{label}? Confirm to send this change to the server.</Copy>
      <Action label={save.busy ? "Saving…" : `Confirm: ${label}`} disabled={save.busy} onPress={() => save.run(task, () => { setConfirm(false); done?.(); })} />
      {!save.busy && <Button label="Cancel" action={() => setConfirm(false)} />}
    </> : <Button label={label} action={() => setConfirm(true)} />}
    {save.notice && <Notice text={save.notice} error={save.error} />}
  </View>;
}
export type Fields = readonly (readonly [key: string, label: string, initial?: string, secure?: boolean])[];
export function LiveForm({ title, label = "Save", fields, task, done }: {
  title: string; label?: string; fields: Fields; task: (values: Record<string, string>) => Promise<unknown>; done?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const save = useSave();
  const form = useForm<Record<string, string>>({ defaultValues: Object.fromEntries(fields.map(([key, , initial]) => [key, initial ?? ""])) });
  const cancel = () => { form.reset(); setOpen(false); };
  return <Card title={title}>
    {!open ? <Button label={title} action={() => setOpen(true)} /> : <>
      {fields.map(([key, name, , secure]) => <Field key={key} name={key} label={name} control={form.control} secureTextEntry={secure} indianPhone={key === "phone" || key === "businessPhone"} keyboardType={key === "phone" || key === "businessPhone" ? "phone-pad" : "default"} />)}
      <Action label={save.busy ? "Saving…" : label} disabled={save.busy} onPress={form.handleSubmit((values) => save.run(() => task(values), () => { cancel(); done?.(); }))} />
      {!save.busy && <Button label="Cancel" action={cancel} />}
    </>}
    {save.notice && <Notice text={save.notice} error={save.error} />}
  </Card>;
}
export const clean = (input: Record<string, string>): Record<string, string> =>
  Object.fromEntries(Object.entries(input).map(([key, value]) => [key, value.trim()] as const).filter(([, value]) => value));
