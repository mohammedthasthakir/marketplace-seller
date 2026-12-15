import { useEffect, useRef, useState, type ReactNode } from "react";
import { Controller, useForm, type Control, type FieldValues, type Path } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { router } from "expo-router";
import { Platform, StyleSheet, Text, type TextInputProps } from "react-native";
import { z } from "zod";
import { ApiError } from "../api/client";
import { developmentEnabled } from "../adapters/adapter-registry";
import { EntryLayout } from "../components/ui/EntryLayout";
import { Button as StyledButton, Input, Panel } from "../components/ui/demo";
import { Toast } from "../components/ui/Toast";
import { codeSchema, phoneSchema, restoreCustomer, requestSellerOtp, verifySellerOtp, startSellerOtpOutcome, selectSeller as selectSellerSession, signOut, useAccess, type SellerSelection } from "../auth";

export function Shell({ title, intro, children, welcome, login, toast }: { title: string; intro: string; children: ReactNode; welcome?: boolean; login?: boolean; toast?: ReactNode }) {
  return <EntryLayout title={title} intro={intro} welcome={welcome} login={login} toast={toast} hideFooter>{welcome ? children : <Panel>{children}</Panel>}</EntryLayout>;
}

export function Action({ label, onPress, disabled = false, secondary = false }: { label: string; onPress: () => void; disabled?: boolean; secondary?: boolean }) {
  return <StyledButton label={label} onPress={onPress} disabled={disabled} primary={!secondary} />;
}

export function Field<T extends FieldValues>({ control, name, label, ...options }: TextInputProps & { control: Control<T>; name: Path<T>; label: string; indianPhone?: boolean }) {
  return <Controller name={name} control={control} render={({ field, fieldState }) => (
    <Input {...options} label={label} autoCapitalize="none" autoCorrect={false} inputRef={field.ref} value={field.value} onChangeText={field.onChange}
      onBlur={field.onBlur} error={fieldState.error?.message} />
  )} />;
}

export function Notice({ text, error = false }: { text: string; error?: boolean }) {
  return <Text accessibilityRole={error ? "alert" : undefined} accessibilityLiveRegion="polite" style={[s.notice, error && s.noticeError]}>{text}</Text>;
}

export function useRequest(initialBusy = false) {
  const lock = useRef(initialBusy);
  const [pending, setPending] = useState(initialBusy);
  const [error, setError] = useState("");
  const [until, setUntil] = useState(0);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!until) return;
    const id = setInterval(() => {
      const time = Date.now();
      setNow(time);
      if (time >= until) setUntil(0);
    }, 1000);
    return () => clearInterval(id);
  }, [until]);
  async function run(action: () => Promise<void>, initial = false) {
    if ((lock.current && !initial) || (Date.now() < until && !initial)) return;
    lock.current = true;
    setPending(true);
    setError("");
    try { await action(); }
    catch (cause) {
      setError(cause instanceof ApiError ? [cause.message, cause.requestId ? `Request ID: ${cause.requestId}` : ""].filter(Boolean).join(" ") : "Could not complete the request. Try again.");
      if (cause instanceof ApiError && cause.status === 429) {
        const time = Date.now();
        setNow(time);
        setUntil(time + (cause.retryAfter ?? 60) * 1000);
      }
    } finally { lock.current = false; setPending(false); }
  }
  return { run, pending, error, cooldown: Math.max(0, Math.ceil((until - now) / 1000)) };
}

export function WelcomeScreen() {
  return <Shell welcome title="Run your business on Partlane" intro="Apply to sell automotive parts or sign in to an existing seller account.">
    <Text style={s.heading}>Get started</Text>
    <Action label="Start or resume an application" onPress={() => router.push("/apply")} />
    <Action label="Seller sign-in" secondary onPress={() => router.push("/sign-in")} />
    <Action label="Browse workspace sections" secondary onPress={() => router.push("/more")} />
    {developmentEnabled && <Action label="Open development workspace" secondary onPress={() => router.push("/development/dashboard")} />}
  </Shell>;
}

const phoneForm = z.object({ phone: phoneSchema });
const otpForm = z.object({ otp: codeSchema });

export function SellerLoginScreen() {
  const customer = useAccess((state) => state.customer);
  const sellerId = useAccess((state) => state.sellerId);
  const req = useRequest(true);
  const started = useRef(false);
  useEffect(() => {
    if (!started.current) { started.current = true; void req.run(restoreCustomer, true); }
  }, []);
  const [challenge, setChallenge] = useState<{ id: string; phone: string; expiry: number; resendAt: number }>();
  const [selection, setSelection] = useState<SellerSelection>();
  const [selectionExpiry, setSelectionExpiry] = useState(0);
  const [time, setTime] = useState(Date.now);
  const [notice, setNotice] = useState<{ id: number; text: string }>();
  const phone = useForm({ resolver: zodResolver(phoneForm), defaultValues: { phone: "" } });
  const otp = useForm({ resolver: zodResolver(otpForm), defaultValues: { otp: "" } });
  useEffect(() => {
    if (!challenge && !selection) return;
    const timer = setInterval(() => setTime(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [challenge, selection]);
  const expires = challenge ? Math.max(0, Math.ceil((challenge.expiry - time) / 1000)) : 0;
  const resend = challenge ? Math.max(0, Math.ceil((challenge.resendAt - time) / 1000)) : 0;
  const selectionRemaining = selection ? Math.max(0, Math.ceil((selectionExpiry - time) / 1000)) : 0;
  const blocked = req.pending || req.cooldown > 0;
  const send = (number: string) => req.run(async () => {
    const result = await requestSellerOtp(number);
    const now = Date.now();
    setTime(now);
    setChallenge({ id: result.challengeId, phone: number, expiry: now + result.expiresInSeconds * 1000, resendAt: now + 30_000 });
    if (challenge) setNotice({ id: now, text: "Code requested. If you requested one recently, your existing code may still be valid." });
    otp.reset();
  });
  const restart = () => void req.run(async () => {
    setChallenge(undefined);
    setSelection(undefined);
    setNotice(undefined);
    setSelectionExpiry(0);
    otp.reset();
    phone.reset();
    await signOut();
  });
  return <Shell login title="Welcome to Partlane" intro={challenge ? "Verify your mobile number to continue securely." : "Enter your Indian mobile number to sign in or start your seller application."}
    toast={notice ? <Toast key={notice.id} message={notice.text} onDismiss={() => setNotice(undefined)} /> : undefined}>
    {req.error ? <Notice error text={req.error} /> : null}
    {req.cooldown > 0 ? <Notice text={`Retry in ${req.cooldown} seconds.`} /> : null}
    {sellerId ? <><Notice text="You are already signed in to a seller workspace." /><Action label="Open seller dashboard" onPress={() => router.replace("/dashboard")} /><Action label="Sign out" secondary disabled={blocked} onPress={() => void req.run(async () => { await signOut(); router.replace("/"); })} /></>
    : selection ? <>
      <Text style={s.heading}>Choose your seller account</Text>
      <Notice text={selectionRemaining ? `Selection expires in ${Math.ceil(selectionRemaining / 60)} minute(s).` : "Selection has expired. Request a new OTP to continue."} />
      {selection.application ? <><Notice text="An application is available for this account." /><Action label="Continue seller onboarding" disabled={blocked} onPress={() => router.replace("/status")} /></> : null}
      {selection.sellers.map((seller) => <Action key={seller.id} label={seller.businessName} disabled={!selectionRemaining || blocked} onPress={() => void req.run(async () => {
        if (Date.now() >= selectionExpiry) throw new ApiError("Selection has expired. Restart OTP login.");
        await selectSellerSession(seller.id);
        router.replace("/dashboard");
      })} />)}
      <Action label="Restart OTP login" secondary disabled={blocked} onPress={restart} />
    </>
    : challenge ? <>
      <Text style={s.heading}>Enter the 6-digit code</Text>
      <Text style={s.copy}>Enter the code for your mobile number ending in {challenge.phone.slice(-4)}.</Text>
      <Notice text={expires ? `Code expires in ${Math.floor(expires / 60)}:${String(expires % 60).padStart(2, "0")}. If you requested a code recently, your existing code may still be valid.` : "This code has expired. Request another code to continue."} />
      <Field control={otp.control} name="otp" label="SMS verification code" keyboardType="number-pad" autoComplete="one-time-code" maxLength={6} />
      <Action label={req.pending ? "Please wait…" : "Verify and continue"} disabled={blocked || !expires} onPress={otp.handleSubmit(({ otp: code }) => req.run(async () => {
        setNotice(undefined);
        if (Date.now() >= challenge.expiry) throw new ApiError("This OTP has expired. Request a new code.");
        let outcome: Awaited<ReturnType<typeof verifySellerOtp>>;
        try { outcome = await verifySellerOtp(challenge.phone, challenge.id, code, Platform.OS === "web" ? "Seller web app" : "Seller mobile app"); }
        catch (error) {
          if (error instanceof ApiError && error.status === 401) {
            otp.setError("otp", { message: `That code is invalid or expired. Check it or request another code.${error.requestId ? ` Request ID: ${error.requestId}` : ""}` });
            return;
          }
          throw error;
        }
        await startSellerOtpOutcome(outcome);
        otp.reset();
        if (outcome.nextStep === "DASHBOARD") router.replace("/dashboard");
        else if (outcome.nextStep === "ONBOARDING") {
          setChallenge(undefined);
          router.replace("/status");
        } else {
          setSelection(outcome);
          const now = Date.now();
          setTime(now);
          setSelectionExpiry(now + 5 * 60 * 1000);
          setChallenge(undefined);
        }
      }))} />
      <Action label={resend ? `Resend in ${resend} seconds` : "Request another OTP"} secondary disabled={blocked || resend > 0} onPress={() => send(challenge.phone)} />
      <Action label="Change mobile number" secondary disabled={blocked} onPress={() => { setChallenge(undefined); setNotice(undefined); otp.reset(); }} />
    </>
    : customer ? <><Notice text="Your applicant session is active." /><Action label="Continue seller onboarding" onPress={() => router.replace("/status")} /><Action label="Sign out and sign in again" secondary onPress={() => void req.run(signOut)} disabled={blocked} /></>
    : <>
      <Field control={phone.control} name="phone" label="Indian mobile number" indianPhone keyboardType="phone-pad" autoComplete="tel-national" maxLength={10} />
      <Action label={req.pending ? "Please wait…" : "Request SMS code"} disabled={blocked} onPress={phone.handleSubmit(({ phone: number }) => send(number))} />
    </>}
  </Shell>;
}

const s = StyleSheet.create({
  heading: { color: "#17202f", fontFamily: "Inter_800ExtraBold", fontSize: 20 },
  copy: { color: "#465770", fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 22 },
  notice: { backgroundColor: "#eaf2ff", color: "#173e74", padding: 12, borderRadius: 8, fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 22 },
  noticeError: { backgroundColor: "#fff0ef", color: "#8a2122" },
});
