import type { ReactNode } from "react";
import { Boxes, ClipboardList, ShieldCheck } from "lucide-react-native";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { palette as p, typefaces as f } from "../../theme/tokens";
import { Button, Copy, Tag } from "./demo";
import { AnimatedEntrance } from "./AnimatedEntrance";
import { SellerIllustration, WorkspaceIllustration } from "./illustrations";

export function EntryLayout({ title, intro, children, welcome, demo = false, hideFooter = false, login = false, toast }: { title: string; intro: string; children: ReactNode; welcome?: boolean; demo?: boolean; hideFooter?: boolean; login?: boolean; toast?: ReactNode }) {
  const { width } = useWindowDimensions();
  const wide = width >= 900 && (welcome || login);
  return <SafeAreaView style={s.safe}><KeyboardAvoidingView style={s.fill} behavior={Platform.OS === "ios" ? "padding" : undefined}>
    <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
      <View style={s.top}><View style={s.brand}><View style={s.mark}><Text style={s.markText}>P</Text></View><Text style={s.wordmark}>partlane</Text></View><Tag>{demo ? "DEMO MODE" : "SELLER API"}</Tag></View>
      <View style={[s.body, !welcome && !wide && s.bodyForm, wide && s.bodyWide]}>
        {wide && login ? <View style={s.loginHero}>
          <Text style={s.heroEyebrow}>PARTLANE FOR SELLERS</Text>
          <AnimatedEntrance><SellerIllustration /></AnimatedEntrance>
          <Text style={s.loginHeroTitle}>Your business, moving forward.</Text>
          <Text style={s.loginHeroCopy}>One place to manage your application and grow your parts business.</Text>
          <View style={s.trustRow}><ShieldCheck size={18} color="#A6E5D9" /><Text style={s.trustCopy}>Sign in with a one-time code</Text></View>
        </View> : wide ? <View style={s.hero}>
          <WorkspaceIllustration color="#A6E5D9" />
          <Text style={s.heroTitle}>Built for the business of parts.</Text>
          {[{ label: "Catalogue & stock", Icon: Boxes }, { label: "Orders & fulfilment", Icon: ClipboardList }, { label: demo ? "Local demo" : "Seller account", Icon: ShieldCheck }].map(({ label, Icon }) => <View style={s.heroItem} key={label}><Icon size={20} color="#A6E5D9" /><Text style={s.heroCopy}>{label}</Text></View>)}
        </View> : null}
        <View style={[s.content, login && wide && s.loginContent]}>
          {login && !wide ? <View style={s.mobileIntro}><WorkspaceIllustration kind="setup" /><View style={s.mobileIntroCopy}><Text style={s.mobileEyebrow}>PARTLANE FOR SELLERS</Text><Text style={s.mobileTitle}>Let's get you started.</Text></View></View> : null}
          <Text accessibilityRole="header" style={s.title}>{title}</Text><Copy>{intro}</Copy>{children}
          {login ? <View style={s.loginFoot}><ShieldCheck size={16} color={p.teal} /><Text style={s.loginFootText}>Use your mobile number to sign in or start an application.</Text></View> : null}
        </View>
      </View>
      {!welcome && !hideFooter ? <View style={s.footer}><Button label="Back to welcome" href="/" /></View> : null}
    </ScrollView>
  </KeyboardAvoidingView>{toast ? <View pointerEvents="box-none" style={s.toastPlacement}><View style={s.toastWidth}>{toast}</View></View> : null}</SafeAreaView>;
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: p.canvas }, fill: { flex: 1 }, scroll: { flexGrow: 1, padding: 16, alignItems: "center", justifyContent: "center", gap: 16 },
  top: { width: "100%", maxWidth: 1100, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 7 },
  brand: { flexDirection: "row", alignItems: "center", gap: 9 }, mark: { backgroundColor: p.navy, width: 36, height: 36, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  markText: { color: "white", fontFamily: f.bold, fontSize: 22 }, wordmark: { color: p.navy, fontFamily: f.bold, fontSize: 23, letterSpacing: -0.7 },
  body: { width: "100%", maxWidth: 1100, borderWidth: 1, borderColor: p.border, backgroundColor: p.surface, borderRadius: 19, overflow: "hidden", shadowColor: p.navyDeep, shadowOpacity: 0.06, shadowRadius: 20, shadowOffset: { width: 0, height: 8 } }, bodyWide: { flexDirection: "row", minHeight: 510 }, bodyForm: { maxWidth: 820 },
  content: { flex: 1, minWidth: 0, width: "100%", maxWidth: 790, padding: 24, gap: 16, alignSelf: "center" },
  title: { fontSize: 30, lineHeight: 37, letterSpacing: -0.8, fontFamily: f.bold, color: p.ink },
  hero: { flex: 1, gap: 18, padding: 36, justifyContent: "center", backgroundColor: p.navyDeep },
  heroTitle: { color: "white", fontSize: 46, lineHeight: 51, letterSpacing: -1.5, fontFamily: f.bold }, heroCopy: { color: "#E0ECFC", fontSize: 15, lineHeight: 23, fontFamily: f.regular, flexShrink: 1 },
  heroItem: { flexDirection: "row", alignItems: "center", gap: 12 }, footer: { width: "100%", maxWidth: 1100, flexDirection: "row", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 },
  loginHero: { flex: 1, minWidth: 0, padding: 36, gap: 14, backgroundColor: p.navyDeep, justifyContent: "center" },
  heroEyebrow: { color: "#A6E5D9", fontFamily: f.semibold, fontSize: 11, letterSpacing: 1.4 },
  loginHeroTitle: { color: p.surface, fontFamily: f.bold, fontSize: 30, lineHeight: 37, letterSpacing: -0.8 },
  loginHeroCopy: { color: "#D7E5F5", fontFamily: f.regular, fontSize: 14, lineHeight: 22 },
  trustRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6 },
  trustCopy: { color: "#D7E5F5", fontFamily: f.semibold, fontSize: 12 },
  loginContent: { justifyContent: "center", padding: 36 },
  mobileIntro: { flexDirection: "row", alignItems: "center", gap: 10, padding: 8, backgroundColor: p.surfaceSubtle, borderRadius: 14 },
  mobileIntroCopy: { flex: 1, gap: 5 },
  mobileEyebrow: { color: p.blue, fontFamily: f.semibold, fontSize: 10, letterSpacing: 1 },
  mobileTitle: { color: p.navy, fontFamily: f.bold, fontSize: 17, lineHeight: 23 },
  loginFoot: { flexDirection: "row", alignItems: "center", gap: 8 },
  loginFootText: { flex: 1, color: p.secondary, fontFamily: f.regular, fontSize: 12, lineHeight: 18 },
  toastPlacement: { position: "absolute", bottom: 20, left: 16, right: 16, alignItems: "center" },
  toastWidth: { width: "100%", maxWidth: 480 },
});
