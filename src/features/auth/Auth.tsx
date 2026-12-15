import { useState, type ReactNode } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { ArrowRight } from "lucide-react-native";
import { StyleSheet, Text } from "react-native";
import { demoLoginSchema, localAuthAdapter } from "../../adapters/local/auth";
import { retryMockStorage, useMockStorageIssue, useMockStore } from "../../adapters/local/store";
import { Actions, Button, Copy, ErrorState, Form, LoadingState, Panel, field, opts, useFeedback } from "../../components/ui/demo";
import { EntryLayout } from "../../components/ui/EntryLayout";
import { palette as p, typefaces as f } from "../../theme/tokens";

export function EntryFrame({ title, intro, children, welcome }: { title: string; intro: string; children: ReactNode; welcome?: boolean }) {
  const hydrated = useMockStore((state) => state.hydrated);
  const storageIssue = useMockStorageIssue((state) => state.issue);
  return <EntryLayout title={title} intro={intro} welcome={welcome} demo>
    {storageIssue === "read" ? <ErrorState title="Can’t open local data" body="Retry loading your saved demo." action={<Button primary label="Retry" onPress={() => void retryMockStorage()} />} /> : !hydrated ? <LoadingState label="Opening demo" /> : <>
      {storageIssue === "write" ? <ErrorState title="Changes aren’t saved yet" body="They may be lost on restart." action={<Button label="Retry save" onPress={() => void retryMockStorage()} />} /> : null}
      {children}
    </>}
  </EntryLayout>;
}

export function Welcome() {
  const { auth, hydrated, offlineSimulated } = useMockStore();
  const { run, feedback } = useFeedback();
  return <EntryFrame welcome title="Welcome to Partlane Seller" intro="Explore the seller workspace with fictional records. Changes stay on this device.">
    <Actions>{hydrated ? auth.signedIn || offlineSimulated ? <Button primary label="Open demo workspace" href="/dashboard" icon={ArrowRight} /> : <Button primary label="Open demo workspace" icon={ArrowRight} onPress={() => void run(async () => { await localAuthAdapter.signInQuickDemo(); router.push("/dashboard"); }, "")} /> : <Copy>Restoring local records…</Copy>}</Actions>{feedback}
    <Actions><Button label="Try demo sign-in" href="/sign-in" /><Button label="Start a seller application" href="/apply" /></Actions>
  </EntryFrame>;
}

export function Login() {
  const mfa = useMockStore((state) => state.auth.mfaStatus);
  return <EntryFrame title="Seller sign-in" intro="Demo credentials are prefilled and never stored.">
    <Panel><Form fields={[field("identifier", "Demo email or phone"), { ...field("password", "Demo password"), secret: true }]}
      initial={{ identifier: "owner@partlane.example", password: "demo-password" }} label="Continue" submit={async (values) => {
        const result = await localAuthAdapter.loginWithCredentials(demoLoginSchema.parse({ ...values, requireMfaStep: mfa === "ENABLED" }));
        router.replace(result.outcome === "MFA_REQUIRED" ? "/mfa-verification" : "/dashboard");
      }} /></Panel>
    <Actions><Button label="Forgot password" href="/password-reset" /><Button label="Activate seller" href="/activation" /></Actions>
  </EntryFrame>;
}
export function PhoneVerification() {
  return <EntryFrame title="Verify applicant phone" intro="No SMS is sent. Use the fictional phone shown here and the demo code on the next screen."><Panel>
    <Form fields={[field("phone", "Fictional 10-digit phone")]} initial={{ phone: "9876501234" }} label="Request demo OTP" submit={async (values) => {
      const result = await localAuthAdapter.requestPhoneOtp(values.phone);
      router.push({ pathname: "/otp-verification", params: { phone: result.phone } });
    }} />
  </Panel><Actions><Button label="Application status" href="/status" /></Actions></EntryFrame>;
}
export function OtpVerification() {
  const { phone } = useLocalSearchParams<{ phone?: string }>();
  return <EntryFrame title="Enter demo OTP" intro="Enter 123456 to simulate verification. No SMS was sent."><Panel>
    {phone ? <Form fields={[field("otp", "Demo OTP code")]} label="Verify demo phone" submit={async (values) => { await localAuthAdapter.verifyPhoneOtp(phone, values.otp); router.replace("/business-details"); }} /> : <Button label="Request a demo OTP" href="/apply" />}
  </Panel></EntryFrame>;
}
export function AccountChallenge({ activation }: { activation?: boolean }) {
  const [requested, setRequested] = useState(false);
  const [complete, setComplete] = useState(false);
  return <EntryFrame title={activation ? "Simulate seller activation" : "Reset demo password"} intro="Only fictional account information, please. Nothing is sent or changed outside this demo.">
    <Panel>{complete ? <><Copy>{activation ? "Demo activation completed." : "Demo password reset recorded."} No password was stored.</Copy><Button primary label="Open demo sign-in" href="/sign-in" /></> : requested ?
      <><Copy>Demo challenge code: 654321</Copy><Form key="confirm" fields={[field("code", "Demo challenge code"), { ...field("newPassword", "New fictional password"), secret: true }]} label={activation ? "Confirm demo activation" : "Confirm demo reset"} submit={async (values) => { await localAuthAdapter.confirmAccountChallenge(values.code, values.newPassword); setComplete(true); }} /></> :
      <Form key="request" fields={[field("email", "Demo email")]} initial={{ email: "owner@partlane.example" }} label="Request demo challenge" submit={async (values) => { await localAuthAdapter.requestAccountChallenge(values.email); setRequested(true); }} />}</Panel>
  </EntryFrame>;
}
export function MfaVerification() {
  return <EntryFrame title="Demo MFA verification" intro="Use code 123456 or an unused recovery code issued in this session. Do not enter a real authenticator code."><Panel>
    <Form fields={[field("code", "Demo MFA code")]} label="Verify and open workspace" submit={async (values) => { await localAuthAdapter.verifyMfaCode(values.code); router.replace("/dashboard"); }} />
  </Panel></EntryFrame>;
}
export function MfaEnrollment() {
  const { auth } = useMockStore();
  return <EntryFrame title="Manage demo MFA" intro="This is a local simulation. Use code 123456; no external authenticator is required."><Panel>
    <Form fields={[field("action", "MFA action", opts(auth.mfaStatus === "ENABLED" ? ["ROTATE_RECOVERY_CODES", "DISABLE_MFA"] : ["ENABLE_MFA"])), field("code", "Demo MFA code")]}
      initial={{ action: auth.mfaStatus === "ENABLED" ? "ROTATE_RECOVERY_CODES" : "ENABLE_MFA" }} key={auth.mfaStatus} label="Confirm simulated action" submit={async (values) => {
        if (values.action === "DISABLE_MFA") { await localAuthAdapter.disableMfa(values.code); router.replace("/security"); }
        else { if (values.action === "ROTATE_RECOVERY_CODES") await localAuthAdapter.rotateRecoveryCodes(values.code); else await localAuthAdapter.enrollTotp(values.code); router.replace("/recovery-codes"); }
      }} />
  </Panel><Actions><Button label="Back to security" href="/security" /></Actions></EntryFrame>;
}
export function RecoveryCodes() {
  const { run, feedback } = useFeedback();
  const codes = localAuthAdapter.getRecoveryCodesOnce();
  return <EntryFrame title="Demo recovery codes" intro="Codes only last in memory until dismissed or the app is reloaded."><Panel>
    {codes.length ? codes.map((code) => <Text style={s.code} selectable key={code}>{code}</Text>) : <Copy>No recovery codes are available in this session.</Copy>}
    <Actions><Button label="Dismiss codes and return" onPress={() => void run(() => { localAuthAdapter.dismissRecoveryCodes(); router.replace("/security"); }, "")} /></Actions>{feedback}
  </Panel></EntryFrame>;
}
const s = StyleSheet.create({
  code: { color: p.ink, fontSize: 16, fontFamily: f.semibold },
});
