import { z } from "zod";
import { api } from "../auth";
import { applicationSchema, agreementLink, checklistSchema } from "./application";
import { ApiError, decode } from "./client";

const rule = z.object({ field: z.string(), name: z.string(), each: z.boolean(), constraints: z.array(z.unknown()) });
const condition = z.object({ field: z.string(), equals: z.string() });
const field = z.object({
  name: z.string(), label: z.string(), type: z.enum(["text", "email", "tel", "url", "number", "select", "multiselect"]),
  required: z.boolean(), readOnly: z.boolean().optional(), visible: z.boolean().optional(),
  requiredWhen: condition.optional(), requiredUnless: condition.optional(), options: z.array(z.string()).optional(),
  optionsEndpoint: z.string().optional(), validation: z.array(rule),
});
const action = z.object({ method: z.enum(["POST", "PATCH", "PUT"]), path: z.string() });
const common = { title: z.string(), complete: z.boolean(), accessible: z.boolean(), actions: z.array(action), blockers: z.array(z.string()) };
const values = z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.array(z.string()), z.null()])).nullable();
const stepsSchema = z.object({
  application: applicationSchema.nullable(), editable: z.boolean(),
  currentStep: z.enum(["business", "owner", "primary-branch", "kyc", "agreement", "submit"]).nullable(), canSubmit: z.boolean(),
  steps: z.array(z.discriminatedUnion("id", [
    z.object({ ...common, id: z.literal("business"), fields: z.array(field), values }),
    z.object({ ...common, id: z.literal("owner"), fields: z.array(field), values }),
    z.object({ ...common, id: z.literal("primary-branch"), fields: z.array(field), values }),
    z.object({ ...common, id: z.literal("kyc"), correctionsAllowed: z.boolean(), documents: checklistSchema.shape.documents,
      upload: z.object({ allowedContentTypes: z.array(z.string()), maximumFileSizeBytes: z.number().int().positive(), expiryDateFormat: z.literal("YYYY-MM-DD"), uploadUrlValidation: z.array(rule), completeValidation: z.array(rule) }) }),
    z.object({ ...common, id: z.literal("agreement"), agreement: agreementLink.nullable() }),
    z.object({ ...common, id: z.literal("submit") }),
  ])).min(1).refine((steps) => new Set(steps.map((step) => step.id)).size === steps.length),
});
export type OnboardingSteps = z.infer<typeof stepsSchema>;
export type OnboardingStep = OnboardingSteps["steps"][number];
export type FormStep = Extract<OnboardingStep, { fields: unknown }>;
export type KycStep = Extract<OnboardingStep, { id: "kyc" }>;
export type OnboardingAction = z.infer<typeof action>;
export const getOnboardingSteps = async (signal: AbortSignal) =>
  decode(await api.get("/seller-applications/me/steps", "customer", signal), stepsSchema);

export function formPayload(fields: FormStep["fields"], input: Record<string, string>) {
  const data: Record<string, string | number | string[]> = {};
  const issues: ConstructorParameters<typeof z.ZodError>[0] = [];
  for (const field of fields) {
    if (field.readOnly || field.visible === false) continue;
    const raw = (input[field.name] ?? "").trim();
    const value = field.type === "multiselect" ? raw.split(",").filter(Boolean) : raw;
    const add = (message: string) => issues.push({ code: "custom", path: [field.name], message });
    if (!value.length) {
      const required = field.required ||
        (field.requiredWhen && input[field.requiredWhen.field] === field.requiredWhen.equals) ||
        (field.requiredUnless && input[field.requiredUnless.field] !== field.requiredUnless.equals);
      if (required) add(`${field.label} is required.`);
      continue;
    }
    let numeric: number | undefined;
    if (field.type === "number") {
      numeric = Number(raw);
      if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw) || !Number.isFinite(numeric)) {
        add("Enter a valid number.");
        continue;
      }
    }
    if (field.options && (Array.isArray(value) ? value.some((entry) => !field.options?.includes(entry)) : !field.options.includes(value))) add(`Select a valid ${field.label}.`);
    for (const rule of field.validation) {
      const entries = Array.isArray(value) && rule.each ? value : [value];
      for (const entry of entries) {
        if (rule.name === "isLength" && typeof entry === "string" && typeof rule.constraints[0] === "number" && typeof rule.constraints[1] === "number" &&
          (entry.length < rule.constraints[0] || entry.length > rule.constraints[1])) add(`Enter ${rule.constraints[0]}–${rule.constraints[1]} characters.`);
        if (rule.name === "isEmail" && typeof entry === "string" && !z.email().safeParse(entry).success) add("Enter a valid email address.");
        if (rule.name === "isUrl" && typeof entry === "string" && !z.httpUrl().safeParse(entry).success) add("Enter a full URL including http:// or https://.");
        if (rule.name === "matches" && typeof entry === "string") {
          const pattern = z.object({ pattern: z.string(), flags: z.string().optional() }).safeParse(rule.constraints[0]);
          if (!pattern.success) throw new ApiError(`Unsupported validation rule for ${field.label}.`);
          let regex: RegExp;
          try { regex = new RegExp(pattern.data.pattern, pattern.data.flags); }
          catch { throw new ApiError(`Invalid validation rule for ${field.label}.`); }
          if (!regex.test(entry)) add(field.type === "tel" ? "Enter a valid Indian mobile number." : `Enter a valid ${field.label}.`);
        }
      }
      if (rule.name === "arrayMaxSize" && Array.isArray(value) && typeof rule.constraints[0] === "number" && value.length > rule.constraints[0]) add(`Select up to ${rule.constraints[0]} options.`);
      if (rule.name === "arrayUnique" && Array.isArray(value) && new Set(value).size !== value.length) add("Select each option only once.");
      if (rule.name === "min" && numeric !== undefined && typeof rule.constraints[0] === "number" && numeric < rule.constraints[0]) add(`Enter a number of at least ${rule.constraints[0]}.`);
      if (rule.name === "max" && numeric !== undefined && typeof rule.constraints[0] === "number" && numeric > rule.constraints[0]) add(`Enter a number no greater than ${rule.constraints[0]}.`);
      if (rule.name === "isNumber" && numeric !== undefined) {
        const options = z.object({ maxDecimalPlaces: z.number().int().nonnegative().optional() }).safeParse(rule.constraints[0]);
        const max = options.success ? options.data.maxDecimalPlaces : undefined;
        if (max !== undefined && (raw.split(".")[1]?.length ?? 0) > max) add(`Enter at most ${max} decimal places.`);
      }
    }
    data[field.name] = numeric ?? value;
  }
  if (issues.length) throw new z.ZodError(issues);
  return data;
}

export function onboardingFormPayload(step: FormStep, values: Record<string, string>, selectedPlace?: string) {
  if (step.id !== "primary-branch") return formPayload(step.fields, values);
  const input = selectedPlace ? { ...values, coordinateSource: "GOOGLE", googlePlaceId: selectedPlace } : values;
  const fields = step.fields.filter((item) => input.coordinateSource === "GOOGLE"
    ? item.name !== "latitude" && item.name !== "longitude"
    : item.name !== "googlePlaceId");
  return formPayload(fields, input);
}

export function requireOnboardingAction(actions: OnboardingAction[], expected: { method: OnboardingAction["method"]; path: `/${string}` }) {
  if (!actions.some((item) => item.method === expected.method && item.path === `/api/v1${expected.path}`)) {
    throw new ApiError("Integration blocked: the expected onboarding action was not provided.");
  }
}
export function runOnboardingAction(actions: OnboardingAction[], expected: { method: OnboardingAction["method"]; path: `/${string}` }, body?: unknown, signal?: AbortSignal) {
  requireOnboardingAction(actions, expected);
  return api.write(expected.path, expected.method, "customer", body, signal, { showValidation: true });
}
export function saveOnboardingForm(step: FormStep, body: Record<string, string | number | string[]>) {
  const [action] = step.actions;
  const allowed = step.id === "business" ? [
    { method: "POST", path: "/api/v1/seller-applications" },
    { method: "PATCH", path: "/api/v1/seller-applications/me" },
  ] : step.id === "owner" ? [{ method: "PUT", path: "/api/v1/seller-applications/me/owner" }]
    : [{ method: "PUT", path: "/api/v1/seller-applications/me/primary-branch" }];
  if (step.actions.length !== 1 || !action || !allowed.some((item) => item.path === action.path && item.method === action.method)) {
    throw new ApiError("Integration blocked: a valid onboarding save action was not provided.");
  }
  const path = action.path.slice("/api/v1".length);
  if (!path.startsWith("/")) throw new ApiError("Integration blocked: invalid onboarding action path.");
  return api.write(`/${path.slice(1)}`, action.method, "customer", body, undefined, { showValidation: true });
}
