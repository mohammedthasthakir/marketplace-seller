import { createContext, useContext, useRef, useState, type ComponentPropsWithRef, type ReactNode } from "react";
import { Link, type Href } from "expo-router";
import { AlertCircle, Check, ChevronDown, ChevronRight, X, type LucideIcon } from "lucide-react-native";
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions, type TextInputProps } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ZodError } from "zod";
import { palette as p, typefaces as f } from "../../theme/tokens";
import { WorkspaceIllustration } from "./illustrations";

export const human = (value: string) => value.replaceAll("_", " ").toLowerCase().replace(/^./, (letter) => letter.toUpperCase());
export function useFeedback() {
  const [feedback, set] = useState<{ text: string; error: boolean }>();
  const active = useRef(false);
  const [busy, setBusy] = useState(false);
  const run = async (action: () => unknown, success = "Updated.") => {
    if (active.current) return;
    active.current = true;
    setBusy(true);
    set(undefined);
    try {
      await action();
      if (success) set({ text: success, error: false });
    } catch (error) { show(error); }
    finally { active.current = false; setBusy(false); }
  };
  function show(error: unknown) {
    set({ text: error instanceof ZodError ? error.issues.map((issue) => `${issue.path.length ? `${issue.path.join(" ")}: ` : ""}${issue.message}`).join("\n") : error instanceof Error ? error.message : "The demo action could not be completed.", error: true });
  }
  return { run, busy, clear: () => set(undefined), feedback: feedback && <Text accessibilityRole={feedback.error ? "alert" : undefined} accessibilityLiveRegion="polite" style={[s.notice, feedback.error && s.danger]}>{feedback.text}</Text> };
}

export function Button({ label, onPress, href, primary, selected, expanded, disabled, busy, icon: Icon }: { label: string; onPress?: () => void; href?: Href; primary?: boolean; selected?: boolean; expanded?: boolean; disabled?: boolean; busy?: boolean; icon?: LucideIcon }) {
  const [focused, focus] = useState(false);
  const [hovered, hover] = useState(false);
  // Expo Router's Slot merges style props. A Pressable style callback is not preserved by that merge.
  const blocked = disabled || busy;
  const child = <Pressable accessibilityRole={href ? "link" : "button"} accessibilityState={{ selected, expanded, disabled: blocked, busy }} aria-pressed={selected} disabled={blocked} onPress={onPress} onFocus={() => focus(true)} onBlur={() => focus(false)} onHoverIn={() => hover(true)} onHoverOut={() => hover(false)} style={StyleSheet.flatten([s.button, hovered && !primary && s.pressed, primary && s.primary, hovered && primary && s.primaryHover, selected && s.selected, blocked && s.disabled, focused && s.focus])}>{busy ? <ActivityIndicator size="small" color={p.secondary} /> : Icon ? <Icon size={17} color={primary && !blocked ? p.surface : p.navy} /> : null}<Text style={[s.buttonText, primary && !blocked && s.white]}>{label}</Text></Pressable>;
  return href && !blocked ? <Link href={href} asChild>{child}</Link> : child;
}
export function Toggle({ label, value, change, disabled }: { label: string; value: boolean; change: (value: boolean) => void; disabled?: boolean }) {
  const [focused, setFocus] = useState(false);
  return <Pressable accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: value, disabled }} aria-checked={value} disabled={disabled} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} onPress={() => change(!value)} style={({ pressed }) => [s.toggle, pressed && s.pressed, disabled && s.disabled, focused && s.focus]}>
    <Text style={s.label}>{label}</Text><View style={s.toggleState}><Copy>{value ? "On" : "Off"}</Copy><View style={[s.toggleTrack, value && s.toggleOn]}><View style={s.toggleThumb} /></View></View>
  </Pressable>;
}
export function Panel({ title, children, action, caption }: { title?: string; children?: ReactNode; action?: ReactNode; caption?: string }) {
  return <View style={s.panel}>{title || action ? <View style={s.panelHead}><View style={s.panelHeading}>{title ? <Text accessibilityRole="header" style={s.heading}>{title}</Text> : null}{caption ? <Copy>{caption}</Copy> : null}</View>{action}</View> : null}{children}</View>;
}
export function Copy({ children }: { children: ReactNode }) { return <Text style={s.copy}>{children}</Text>; }
export function Disclosure({ label, children }: { label: string; children: ReactNode }) {
  const [expanded, setExpanded] = useState(false);
  return <View style={s.disclosure}><Actions><Button label={expanded ? `Hide ${label.toLowerCase()}` : label} icon={expanded ? ChevronDown : ChevronRight} expanded={expanded} onPress={() => setExpanded(!expanded)} /></Actions>
    <View style={expanded ? s.disclosureBody : s.hidden}>{children}</View></View>;
}
export function Facts({ items }: { items: readonly { label: string; value: ReactNode }[] }) {
  return <View style={s.facts}>{items.map(({ label, value }) => <View key={label} style={s.fact}><Copy>{label}</Copy><Text style={s.factValue}>{value}</Text></View>)}</View>;
}
export function Tag({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "success" | "warning" | "danger" | "neutral" }) {
  return <Text style={[s.tag, tone === "success" && s.tagSuccess, tone === "warning" && s.tagWarning, tone === "danger" && s.tagDanger, tone === "neutral" && s.tagNeutral]}>{children}</Text>;
}
export function Status({ value }: { value: string }) {
  const tone = /REJECT|CANCEL|FAIL|OUT_OF_STOCK|REVOKED/.test(value) ? "danger" : /PENDING|LOW_STOCK|REQUEST|UNREAD/.test(value) ? "warning" : /^(ACTIVE|PAID|DELIVERED|COMPLETED|.*APPROVED|ACCEPTED|READY_FOR_PICKUP)$/.test(value) ? "success" : /DRAFT|ARCHIV|INACTIVE|^READ$/.test(value) ? "neutral" : "info";
  const labels: Record<string, string> = { PENDING_SELLER_ACCEPTANCE: "Awaiting acceptance", SUBMITTED_UNDER_DEMO_REVIEW: "In review", SIMULATED_APPROVED: "Demo approved", SIMULATED_REJECTED: "Demo rejected" };
  return <Tag tone={tone}>{labels[value] ?? human(value)}</Tag>;
}
export function Actions({ children }: { children: ReactNode }) { return <View style={s.actions}>{children}</View>; }
export function FieldGrid({ children }: { children: ReactNode }) { return <View style={s.fieldGrid}>{children}</View>; }
export function FieldCell({ children }: { children: ReactNode }) { return <View style={s.fieldCell}>{children}</View>; }
export function Input({ label, icon: Icon, error, inputRef, indianPhone, ...props }: TextInputProps & { label: string; icon?: LucideIcon; error?: string; inputRef?: ComponentPropsWithRef<typeof TextInput>["ref"]; indianPhone?: boolean }) {
  const [focused, focus] = useState(false);
  return <View style={s.field}><Text style={s.label}>{label}</Text><View style={[s.inputShell, focused && s.inputFocused, error && s.invalid]}>{indianPhone ? <IndiaCountryCode disabled={props.editable === false} /> : null}{Icon ? <Icon size={17} color={p.secondary} /> : null}<TextInput placeholderTextColor={p.secondary} {...props} ref={inputRef} accessibilityLabel={label} onFocus={(event) => { focus(true); props.onFocus?.(event); }} onBlur={(event) => { focus(false); props.onBlur?.(event); }} style={[s.input, props.multiline && s.multiline]} /></View>{error ? <Text accessibilityRole="alert" style={s.fieldError}>{error}</Text> : null}</View>;
}
function IndiaCountryCode({ disabled }: { disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const [focused, setFocus] = useState(false);
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel="Country code: India (+91)" accessibilityState={{ expanded: open, disabled }} disabled={disabled} onPress={() => setOpen(true)} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} style={[s.countryCode, focused && s.focus]}>
      <Text style={s.countryCodeText}>IN +91</Text><ChevronDown size={14} color={p.secondary} />
    </Pressable>
    <Modal visible={open} transparent animationType="none" onRequestClose={() => setOpen(false)}>
      <View style={s.scrim}>
        <Pressable accessible={false} importantForAccessibility="no" tabIndex={-1} style={s.backdrop} onPress={() => setOpen(false)} />
        <View accessibilityViewIsModal style={[s.sheet, s.dialog]}>
          <View style={s.sheetHead}><View style={s.panelHeading}><Text accessibilityRole="header" style={s.heading}>Country code</Text><Copy>Only Indian numbers are supported.</Copy></View><Button label="Close" icon={X} onPress={() => setOpen(false)} /></View>
          <Pressable accessibilityRole="radio" accessibilityLabel="India (+91)" accessibilityState={{ checked: true }} onPress={() => setOpen(false)} style={[s.option, s.optionSelected]}><Text style={[s.optionText, s.optionTextSelected]}>India (+91)</Text><View style={[s.check, s.checkActive]}><Check size={15} color={p.surface} /></View></Pressable>
        </View>
      </View>
    </Modal>
  </>;
}
export type Option = { value: string; label: string };
export function Select({ label, options, value, change, multiple, error, disabled }: { label: string; options: readonly Option[]; value: string; change: (value: string) => unknown; multiple?: boolean; error?: string; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [focused, setFocus] = useState(false);
  const [optionFocus, setOptionFocus] = useState<string>();
  const [draft, setDraft] = useState<string[]>([]);
  const { run, busy, feedback, clear } = useFeedback();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const selected = multiple ? draft : [value];
  const summary = options.filter((row) => (multiple ? value.split(",").filter(Boolean) : [value]).includes(row.value)).map((row) => row.label).join(", ");
  const filtered = options.filter((row) => row.label.toLowerCase().includes(query.toLowerCase()));
  const close = () => { setOpen(false); setQuery(""); setOptionFocus(undefined); };
  const commit = (next: string) => void run(async () => { await change(next); close(); }, "");
  return <View style={s.field}>
    <Text style={s.label}>{label}</Text>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: open, disabled }} disabled={disabled} accessibilityLabel={`${label}: ${summary || "Choose"}`} onPress={() => { clear(); setDraft(value.split(",").filter(Boolean)); setOpen(true); }} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} style={[s.select, error && s.invalid, disabled && s.disabled, focused && s.focus]}><Copy>{summary || "Choose…"}</Copy><ChevronDown color={p.blue} size={16} /></Pressable>
    {error ? <Text accessibilityRole="alert" style={s.fieldError}>{error}</Text> : null}
    <Modal visible={open} transparent animationType="none" onRequestClose={() => { if (!busy) close(); }}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={[s.scrim, width < 700 && s.scrimBottom]}>
        <Pressable accessible={false} importantForAccessibility="no" tabIndex={-1} style={s.backdrop} disabled={busy} onPress={close} />
        <View accessibilityViewIsModal style={[s.sheet, width < 700 && { paddingBottom: 18 + insets.bottom }, width >= 700 && s.dialog]}>
          {width < 700 ? <View style={s.sheetHandle} /> : null}
          <View style={s.sheetHead}><View style={s.panelHeading}><Text accessibilityRole="header" style={s.heading}>{label}</Text>{multiple ? <Copy>{selected.length} selected</Copy> : null}</View><Button label="Close" icon={X} disabled={busy} onPress={close} /></View>
          {options.length > 8 ? <Input label={`Find ${label.toLowerCase()}`} value={query} onChangeText={setQuery} /> : null}
          <ScrollView style={s.optionScroll} contentContainerStyle={s.optionList} keyboardShouldPersistTaps="handled">
            {filtered.map((row) => {
              const checked = selected.includes(row.value);
              return <Pressable key={row.value} disabled={busy} accessibilityRole={multiple ? "checkbox" : "radio"} accessibilityState={{ checked, disabled: busy }} aria-checked={checked} onFocus={() => setOptionFocus(row.value)} onBlur={() => setOptionFocus(undefined)} onPress={() => {
                if (multiple) setDraft((current) => current.includes(row.value) ? current.filter((item) => item !== row.value) : [...current, row.value]);
                else commit(row.value);
              }} style={[s.option, checked && s.optionSelected, optionFocus === row.value && s.focus]}><Text style={[s.optionText, checked && s.optionTextSelected]}>{row.label}</Text><View style={[s.check, checked && s.checkActive]}>{checked ? <Check size={15} color={p.surface} /> : null}</View></Pressable>;
            })}
            {!filtered.length ? <EmptyState title="No options found" body="Try a different search term." compact /> : null}
          </ScrollView>
          {feedback}{multiple ? <Button primary busy={busy} label="Apply selection" onPress={() => commit(draft.join(","))} /> : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  </View>;
}

export type Values = Record<string, string>;
export type FormField = { key: string; label?: string; options?: readonly Option[]; multiple?: boolean; numeric?: boolean; signed?: boolean; readOnly?: boolean; multiline?: boolean; secret?: boolean; indianPhone?: boolean; group?: string };
export const field = (key: string, label?: string, options?: readonly Option[], multiple?: boolean, group?: string): FormField => ({ key, label, options, multiple, group });
export const num = (key: string, label?: string): FormField => ({ key, label, numeric: true });
export const opts = (values: readonly string[]): Option[] => values.map((value) => ({ value, label: human(value) }));
export const named = (values: readonly { id: string; name: string }[]): Option[] => values.map(({ id, name }) => ({ value: id, label: name }));
export const number = (value: string | undefined) => value?.trim() ? Number(value) : NaN;
export const multi = (value: string | undefined) => value?.split(",").filter(Boolean) ?? [];
export function Form({ fields, initial, submit, label = "Save changes", children, disabled = false }: { fields: readonly FormField[]; initial?: object; submit: (values: Values) => unknown; label?: string; children?: ReactNode; disabled?: boolean }) {
  const [values, setValues] = useState<Values>(() => Object.fromEntries(Object.entries(initial ?? {}).map(([key, value]) => [key, Array.isArray(value) ? value.join(",") : String(value ?? "")])));
  const [errors, setErrors] = useState<Values>({});
  const { run, busy, clear, feedback } = useFeedback();
  const { width } = useWindowDimensions();
  const columns = width >= 760 && fields.length >= 4;
  const groups: { name?: string; fields: FormField[] }[] = [];
  fields.forEach((item) => {
    const last = groups[groups.length - 1];
    if (last && last.name === item.group) last.fields.push(item);
    else groups.push({ name: item.group, fields: [item] });
  });
  return <View style={s.form}>{groups.map(({ name, fields: groupFields }) => <View key={groupFields[0].key} style={s.fieldStack}>
    {name ? <Text accessibilityRole="header" style={s.formSection}>{name}</Text> : null}
    <View style={columns ? s.formGrid : s.fieldStack}>{groupFields.map((item) => {
    const title = item.label ?? item.key.replace(/([A-Z])/g, " $1").replace(/^./, (letter) => letter.toUpperCase());
    const change = (value: string) => { clear(); setValues((current) => ({ ...current, [item.key]: value })); setErrors((current) => current[item.key] ? { ...current, [item.key]: "" } : current); };
    const indianPhone = !item.readOnly && (item.indianPhone || item.key === "phone" || item.key === "businessPhone");
    const inputMode = item.numeric ? undefined : indianPhone ? "tel" : /email/i.test(item.key) ? "email" : /phone/i.test(item.key) ? "tel" : /otp|postalCode|hsnCode/i.test(item.key) ? "numeric" : /website/i.test(item.key) ? "url" : undefined;
    return <View key={item.key} style={columns && (item.multiline ? s.formFull : s.formCell)}>{item.options
      ? <Select label={title} value={values[item.key] ?? ""} options={item.options} multiple={item.multiple} change={change} error={errors[item.key]} disabled={busy || disabled || item.readOnly} />
      : <Input label={title} value={values[item.key] ?? ""} editable={!busy && !disabled && !item.readOnly} indianPhone={indianPhone} multiline={item.multiline} secureTextEntry={item.secret} autoCapitalize="none" inputMode={inputMode} keyboardType={item.numeric ? (item.signed || /quantityChange/.test(item.key) ? "numbers-and-punctuation" : "decimal-pad") : "default"} onChangeText={change} error={errors[item.key]} />}</View>;
  })}</View></View>)}{children}{feedback}<Actions><Button primary busy={busy} disabled={disabled} label={label} onPress={() => void run(async () => {
    setErrors({});
    try { await submit(values); }
    catch (error) {
      if (!(error instanceof ZodError)) throw error;
      const inline: Values = {};
      const remaining = error.issues.filter((issue) => {
        const key = String(issue.path[0] ?? "");
        if (!fields.some((item) => item.key === key)) return true;
        inline[key] ??= issue.message;
        return false;
      });
      setErrors(inline);
      throw new Error(remaining.length ? remaining.map((issue) => issue.message).join("\n") : "Check the highlighted fields.");
    }
  })} /></Actions></View>;
}

export function Confirm({ label, message, action, primary = false }: { label: string; message: string; action: () => unknown; primary?: boolean }) {
  const [show, setShow] = useState(false);
  const { run, busy, clear, feedback } = useFeedback();
  return <View style={s.field}><Actions><Button label={label} primary={primary} onPress={() => { clear(); setShow(true); }} /></Actions>{!show ? feedback : null}
    <Modal visible={show} transparent animationType="none" onRequestClose={() => { if (!busy) setShow(false); }}>
      <View style={s.scrim}>
        <Pressable accessible={false} importantForAccessibility="no" tabIndex={-1} style={s.backdrop} disabled={busy} onPress={() => setShow(false)} />
        <View accessibilityViewIsModal style={[s.sheet, s.dialog, s.confirmDialog]}>
          <View style={s.confirmIcon}><AlertCircle size={22} color={p.warning} /></View><Text accessibilityRole="header" style={s.heading}>{label}</Text><Copy>{message}</Copy>{feedback}
          <Actions><Button primary busy={busy} label="Confirm" onPress={() => void run(async () => { await action(); setShow(false); })} /><Button disabled={busy} label="Cancel" onPress={() => setShow(false)} /></Actions>
        </View>
      </View>
    </Modal>
  </View>;
}

export function LoadingState({ label = "Loading your workspace" }: { label?: string }) {
  return <View style={s.state}><ActivityIndicator color={p.blue} accessibilityLabel={label} /><Text style={s.heading}>{label}</Text><Copy>Restoring local development data.</Copy></View>;
}
export function ErrorState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return <View style={s.state}><View style={[s.emptyIcon, s.errorIcon]}><AlertCircle color={p.error} size={24} /></View><Text accessibilityRole="alert" style={s.heading}>{title}</Text><Copy>{body}</Copy>{action ? <Actions>{action}</Actions> : null}</View>;
}
export function EmptyState({ title = "No records found", body = "Try changing your filters or add a demo record.", compact = false }: { title?: string; body?: string; compact?: boolean }) {
  return <View style={[s.empty, compact && s.emptyCompact]}>{!compact ? <WorkspaceIllustration /> : null}<Text style={s.heading}>{title}</Text><Copy>{body}</Copy></View>;
}

export type Row = { id: string; title: string; sub?: string; status?: string; value?: string; icon?: LucideIcon; thumbnail?: ReactNode };
export const CompactRowsContext = createContext(false);
export function Rows({ rows, href, action, empty, paginate = true }: { rows: Row[]; href?: (id: string) => Href; action?: (id: string) => void; empty?: { title: string; body: string }; paginate?: boolean }) {
  const [page, setPage] = useState(0);
  const wide = useWindowDimensions().width >= 700;
  const compact = useContext(CompactRowsContext);
  const active = Math.min(page, Math.max(0, Math.ceil(rows.length / 10) - 1));
  const visible = paginate ? rows.slice(active * 10, active * 10 + 10) : rows;
  return <>{rows.length ? <View>{visible.map((row, index) => <RecordRow key={row.id} row={row} wide={wide} compact={compact} first={index === 0} href={href?.(row.id)} action={action && (() => action(row.id))} />)}</View> : <EmptyState {...empty} />}
    {paginate && rows.length > 10 ? <Actions>{active > 0 ? <Button label="Previous" onPress={() => setPage(active - 1)} /> : null}<Copy>Page {active + 1} of {Math.ceil(rows.length / 10)}</Copy>{(active + 1) * 10 < rows.length ? <Button label="Next" onPress={() => setPage(active + 1)} /> : null}</Actions> : null}</>;
}
function RecordRow({ row, href, action, first, compact, wide }: { row: Row; href?: Href; action?: () => void; first: boolean; compact: boolean; wide: boolean }) {
  const [focused, focus] = useState(false);
  const [hovered, hover] = useState(false);
  const Icon = row.icon;
  const status = row.status ?? "";
  const content = <>{row.thumbnail ?? (Icon ? <View style={s.recordIcon}><Icon size={18} color={p.blue} /></View> : null)}<View style={[s.recordText, wide && s.recordWide]}><View style={s.recordMain}><Text style={s.label}>{row.title}</Text>{row.sub ? <Copy>{row.sub}</Copy> : null}</View>
    {row.value || status ? <View style={s.recordMeta}>{row.value ? <Text style={s.recordValue}>{row.value}</Text> : null}{status ? <Status value={status} /> : null}</View> : null}</View>{href || action ? <ChevronRight size={17} color={p.blue} /> : null}</>;
  const style = [s.record, compact && s.recordCompact, !first && s.recordDivider, hovered && s.pressed, focused && s.focus];
  if (!href && !action) return <View style={style}>{content}</View>;
  const child = <Pressable accessibilityRole={href ? "link" : "button"} onPress={action} onFocus={() => focus(true)} onBlur={() => focus(false)} onHoverIn={() => hover(true)} onHoverOut={() => hover(false)} style={StyleSheet.flatten(style)}>{content}</Pressable>;
  return href ? <Link href={href} asChild>{child}</Link> : child;
}
const s = StyleSheet.create({
  button: { minHeight: 46, alignItems: "center", justifyContent: "center", paddingHorizontal: 16, paddingVertical: 9, borderWidth: 1, borderColor: p.borderStrong, borderRadius: 10, backgroundColor: p.surface, flexShrink: 1, flexDirection: "row", gap: 7 },
  buttonText: { fontFamily: f.semibold, fontSize: 14, color: p.navy, textAlign: "center", flexShrink: 1 },
  primary: { backgroundColor: p.blue, borderColor: p.blue }, primaryHover: { backgroundColor: p.navySoft }, white: { color: p.surface },
  selected: { backgroundColor: p.blueSoft, borderColor: p.blue }, pressed: { backgroundColor: p.selection }, focus: { outlineWidth: 2, outlineColor: p.focus, outlineStyle: "solid" },
  disabled: { backgroundColor: p.surfaceSubtle, borderColor: p.border },
  toggle: { minHeight: 48, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, borderBottomWidth: 1, borderColor: p.border, paddingHorizontal: 3 },
  toggleState: { flexDirection: "row", alignItems: "center", gap: 8 }, toggleTrack: { width: 44, height: 26, padding: 3, borderRadius: 14, backgroundColor: p.muted, justifyContent: "center", alignItems: "flex-start" },
  toggleOn: { backgroundColor: p.blue, alignItems: "flex-end" }, toggleThumb: { width: 20, height: 20, borderRadius: 10, backgroundColor: p.surface },
  panel: { padding: 16, gap: 14, backgroundColor: p.surface, borderWidth: 1, borderColor: p.border, borderRadius: 16, minWidth: 0 },
  panelHead: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10 },
  panelHeading: { flexGrow: 1, flexShrink: 1, gap: 3, minWidth: 0 },
  heading: { color: p.ink, fontFamily: f.semibold, fontSize: 18, lineHeight: 24, letterSpacing: -0.35 },
  copy: { color: p.secondary, fontFamily: f.regular, fontSize: 14, lineHeight: 21, flexShrink: 1 },
  disclosure: { gap: 10 }, disclosureBody: { gap: 8, borderLeftWidth: 2, borderColor: p.border, paddingLeft: 12 }, hidden: { display: "none" },
  facts: { flexDirection: "row", flexWrap: "wrap", gap: 8 }, fact: { flexGrow: 1, flexBasis: 110, minWidth: 0, backgroundColor: p.surfaceSubtle, borderRadius: 12, padding: 10, gap: 4 },
  factValue: { fontFamily: f.semibold, fontSize: 15, color: p.ink }, invalid: { borderColor: p.error }, fieldError: { color: p.error, fontSize: 14, fontFamily: f.regular },
  tag: { alignSelf: "center", paddingVertical: 4, paddingHorizontal: 8, borderRadius: 20, color: p.navy, backgroundColor: p.blueSoft, fontFamily: f.semibold, fontSize: 12, flexShrink: 1 },
  tagSuccess: { color: p.success, backgroundColor: p.successSurface }, tagWarning: { color: "#794701", backgroundColor: p.warningSurface },
  tagDanger: { color: p.error, backgroundColor: p.errorSurface }, tagNeutral: { color: p.secondary, backgroundColor: "#EDF1F5" },
  actions: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8, flexShrink: 1 },
  field: { gap: 6 },   label: { fontFamily: f.semibold, fontSize: 13, color: p.ink, flexShrink: 1 },
  inputShell: { paddingHorizontal: 12, gap: 8, flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: p.border, borderRadius: 10, backgroundColor: p.surface },
  inputFocused: { borderColor: p.blue, borderWidth: 2, paddingHorizontal: 11 },
  input: { flex: 1, minWidth: 0, minHeight: 46, paddingVertical: 10, fontFamily: f.regular, fontSize: 14, color: p.ink, outlineWidth: 0, outlineStyle: "solid" },
  countryCode: { minHeight: 38, flexDirection: "row", alignItems: "center", gap: 4, paddingRight: 9, borderRightWidth: 1, borderRightColor: p.border },
  countryCodeText: { color: p.ink, fontFamily: f.semibold, fontSize: 13 },
  multiline: { minHeight: 96, textAlignVertical: "top" }, form: { gap: 16, width: "100%", maxWidth: 760 },
  fieldStack: { gap: 13 }, formGrid: { flexDirection: "row", flexWrap: "wrap", gap: 14, alignItems: "flex-start" },
  formSection: { borderBottomWidth: 1, borderColor: p.border, paddingBottom: 7, fontFamily: f.bold, fontSize: 15, color: p.ink },
  formCell: { flexBasis: "46%", flexGrow: 1, minWidth: 0 }, formFull: { flexBasis: "100%" },
  fieldGrid: { flexDirection: "row", flexWrap: "wrap", alignItems: "flex-start", gap: 10 }, fieldCell: { flexBasis: 175, flexGrow: 1, minWidth: 0 },
  select: { minHeight: 46, paddingHorizontal: 12, paddingVertical: 8, borderColor: p.border, borderWidth: 1, borderRadius: 10, backgroundColor: p.surface, flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  scrim: { flex: 1, padding: 18, backgroundColor: "rgba(6,31,66,0.42)", alignItems: "center", justifyContent: "center" },
  scrimBottom: { padding: 0, justifyContent: "flex-end" },
  backdrop: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
  sheet: { width: "100%", maxHeight: "82%", padding: 18, gap: 14, backgroundColor: p.surface, borderTopLeftRadius: 22, borderTopRightRadius: 22, shadowColor: p.navyDeep, shadowOpacity: 0.18, shadowRadius: 24 },
  dialog: { maxWidth: 480, borderRadius: 18, maxHeight: "76%" }, confirmDialog: { maxWidth: 420, alignItems: "flex-start" },
  sheetHandle: { alignSelf: "center", width: 42, height: 4, borderRadius: 4, backgroundColor: p.borderStrong },
  sheetHead: { flexDirection: "row", alignItems: "center", gap: 10 },
  optionScroll: { flexGrow: 0 }, optionList: { gap: 5 },
  option: { minHeight: 48, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 9, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  optionSelected: { backgroundColor: p.blueSoft }, optionText: { flex: 1, minWidth: 0, color: p.ink, fontFamily: f.regular, fontSize: 15 }, optionTextSelected: { color: p.navy, fontFamily: f.semibold },
  check: { width: 22, height: 22, borderRadius: 11, borderWidth: 1, borderColor: p.borderStrong, alignItems: "center", justifyContent: "center" }, checkActive: { borderColor: p.blue, backgroundColor: p.blue },
  confirmIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: p.warningSurface, alignItems: "center", justifyContent: "center" },
  notice: { color: p.success, backgroundColor: p.successSurface, padding: 10, borderRadius: 8, fontSize: 14, lineHeight: 21 },
  danger: { color: p.error, backgroundColor: p.errorSurface },
  record: { minHeight: 54, paddingVertical: 11, paddingHorizontal: 3, flexDirection: "row", alignItems: "center", gap: 10 },
  recordCompact: { minHeight: 44, paddingVertical: 5 },
  recordDivider: { borderTopWidth: 1, borderColor: p.border },
  recordIcon: { width: 34, height: 34, borderRadius: 9, backgroundColor: p.blueSoft, alignItems: "center", justifyContent: "center" },
  recordText: { flex: 1, minWidth: 0, gap: 6 }, recordWide: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", columnGap: 12 },
  recordMain: { flexShrink: 1, minWidth: 0, gap: 3 }, recordMeta: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 7, maxWidth: "100%" },
  recordValue: { fontFamily: f.semibold, fontSize: 14, color: p.ink, fontVariant: ["tabular-nums"], flexShrink: 1 },
  state: { minHeight: 210, justifyContent: "center", alignItems: "center", gap: 8, padding: 24, backgroundColor: p.surface, borderWidth: 1, borderColor: p.border, borderRadius: 15 },
  empty: { minHeight: 150, justifyContent: "center", alignItems: "center", gap: 7, padding: 20, backgroundColor: p.surfaceSubtle, borderRadius: 12 },
  emptyCompact: { minHeight: 100 }, emptyIcon: { width: 48, height: 48, borderRadius: 14, backgroundColor: p.blueSoft, alignItems: "center", justifyContent: "center" }, errorIcon: { backgroundColor: p.errorSurface },
});
