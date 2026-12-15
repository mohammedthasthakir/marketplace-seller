import { useState, type ReactNode } from "react";
import { Link } from "expo-router";
import { ArrowLeft, Banknote, Bell, Boxes, ChevronRight, CircleHelp, ClipboardList, CreditCard, FileText, Grid2X2, House, Menu, PackageOpen, PanelLeftClose, PanelLeftOpen, Receipt, RotateCcw, Settings, ShieldCheck, Star, Store, Tag as TagIcon, Truck, UserRound, Users, Warehouse } from "lucide-react-native";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMockStore } from "../../adapters/local/store";
import { Tag } from "../../components/ui/demo";
import { palette as p, typefaces as f } from "../../theme/tokens";
import { groups, links, route, type WorkspaceArea } from "./navigation";

const tabs = [["dashboard", "Home"], ["catalogue", "Catalogue"], ["orders", "Orders"], ["inventory", "Stock"], ["more", "More"]] as const;
const sectionIcon = {
  dashboard: House, catalogue: Grid2X2, orders: ClipboardList, inventory: Boxes, branches: Warehouse, more: Menu,
  offers: TagIcon, shipments: Truck, returns: RotateCcw, earnings: Banknote, settlements: Receipt, payouts: CreditCard,
  tax: FileText, support: CircleHelp, team: Users, notifications: Bell, reviews: Star, profile: UserRound, security: ShieldCheck, settings: Settings,
};

function NavItem({ area, label, active, mode }: { area: WorkspaceArea; label: string; active?: boolean; mode: "tab" | "rail" | "sidebar" | "directory" }) {
  const [focused, setFocus] = useState(false);
  const [hovered, setHover] = useState(false);
  const Icon = sectionIcon[area];
  const tab = mode === "tab";
  const rail = mode === "rail";
  const directory = mode === "directory";
  const dark = !tab && !directory;
  return <Link href={route(area)} asChild><Pressable accessibilityRole="link" accessibilityLabel={label} accessibilityState={{ selected: active }} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} onHoverIn={() => setHover(true)} onHoverOut={() => setHover(false)} style={StyleSheet.flatten([tab ? s.tab : rail ? s.railItem : directory ? s.tool : s.nav, (active || hovered) && (dark ? s.navActive : s.tabActive), focused && s.focus])}>
    <View style={directory ? s.toolIcon : tab ? [s.tabIcon, active && s.activeIcon] : undefined}><Icon size={tab ? 19 : 18} color={dark ? active ? "#A9F0DF" : "#CFDCE8" : active || directory ? p.blue : p.secondary} /></View>
    <Text numberOfLines={1} style={tab ? [s.tabLabel, active && s.tabLabelActive] : rail ? s.railLabel : directory ? s.toolLabel : s.navLabel}>{label}</Text>
    {directory ? <ChevronRight size={16} color={p.secondary} /> : null}
  </Pressable></Link>;
}

function HeaderLink({ target, label, icon: Icon, unread, back }: { target: ReturnType<typeof route>; label: string; icon: typeof Bell; unread?: boolean; back?: boolean }) {
  const [focus, setFocus] = useState(false);
  return <Link href={target} dismissTo={back} asChild><Pressable accessibilityRole="link" accessibilityLabel={label} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} style={StyleSheet.flatten([s.icon, focus && s.focus])}><Icon size={19} color={p.navy} />{unread ? <View style={s.dot} /> : null}</Pressable></Link>;
}

export function WorkspaceFrame({ area, parent, children }: { area: WorkspaceArea; parent?: boolean; children: ReactNode }) {
  const profile = useMockStore((state) => state.db.profile);
  const role = useMockStore((state) => state.auth.role);
  const unread = useMockStore((state) => state.db.notifications.filter((item) => !item.readAt).length);
  return <WorkspaceLayout area={area} parent={parent} demo identity={profile.displayName || profile.businessName}
    sellerCode={profile.sellerCode} role={role} unread={unread}>{children}</WorkspaceLayout>;
}

export function WorkspaceLayout({ area, parent, children, demo = false, identity, sellerCode, role, unread, title: pageTitle, subtitle }: {
  area: WorkspaceArea; parent?: boolean; children: ReactNode; demo?: boolean; identity?: string; sellerCode?: string;
  role?: string; unread?: number; title?: string; subtitle?: string;
}) {
  const { width } = useWindowDimensions();
  const [collapsed, setCollapsed] = useState(false);
  const [collapseFocus, setCollapseFocus] = useState(false);
  const desktop = width >= 1100;
  const tablet = width >= 760 && !desktop;
  const sidebar = desktop || tablet;
  const expanded = desktop && !collapsed;
  const compact = tablet || collapsed;
  const title = links.find(([value]) => value === area)?.[1] ?? "All tools";
  const group = groups.find((item) => item.items.some(([value]) => value === area))?.title ?? "WORKSPACE";
  return <SafeAreaView style={s.safe} edges={["top", "bottom", "left", "right"]}><KeyboardAvoidingView style={s.layout} behavior={Platform.OS === "ios" ? "padding" : undefined}>
    {sidebar ? <View style={[s.sidebar, compact && s.rail]}>
      <View style={[s.brand, compact && s.railBrand]}><View style={s.mark}><Text style={s.markText}>P</Text></View>{expanded ? <View><Text style={s.brandName}>partlane</Text><Text style={s.brandSub}>SELLER CENTER</Text></View> : null}</View>
      <ScrollView contentContainerStyle={compact ? s.railScroll : s.sideScroll}>{expanded ? groups.map((item) => <View key={item.title} style={s.group}>
        <Text style={s.groupLabel}>{item.title}</Text>{item.items.map(([value, name]) => <NavItem key={value} area={value} label={name} active={value === area} mode="sidebar" />)}
      </View>) : tabs.map(([key, name]) => <NavItem key={key} area={key} label={name} active={key === area || (key === "more" && !tabs.some(([item]) => item === area))} mode="rail" />)}</ScrollView>
      {expanded && role ? <View style={s.sideEnd}><View style={s.sideDot} /><Text style={s.navLabel}>{role === "OWNER" ? "Seller owner" : "Seller staff"}</Text></View> : null}
    </View> : null}
    <View style={s.main}>
      <View style={[s.top, desktop && s.topWide]}>
        <View style={s.topLeft}>{desktop ? <Pressable accessibilityRole="button" accessibilityLabel={collapsed ? "Expand sidebar" : "Collapse sidebar"} accessibilityState={{ expanded: !collapsed }} onFocus={() => setCollapseFocus(true)} onBlur={() => setCollapseFocus(false)} onPress={() => setCollapsed(!collapsed)} style={[s.icon, collapseFocus && s.focus]}>{collapsed ? <PanelLeftOpen size={19} color={p.navy} /> : <PanelLeftClose size={19} color={p.navy} />}</Pressable> : null}
          {parent ? <HeaderLink back target={route(area)} label={`Back to ${title}`} icon={ArrowLeft} /> : sidebar ? <View style={s.identity}><Store size={18} color={p.blue} /></View> : <View style={[s.mark, s.mobileMark]}><Text style={s.markText}>P</Text></View>}
          <View style={s.topName}><Text numberOfLines={1} style={s.topTitle}>{sidebar ? identity || "Partlane Seller" : "Partlane Seller"}</Text>{sidebar ? <Text style={s.topSub}>{sellerCode ? `${sellerCode} · ` : ""}Seller workspace</Text> : null}</View>
        </View>
        <Tag tone="neutral">{demo ? "DEMO MODE" : "SELLER API"}</Tag><HeaderLink target={route("notifications")} label={unread === undefined ? "Notifications" : `Notifications, ${unread} unread`} icon={Bell} unread={unread !== undefined && unread > 0} />
      </View>
      <ScrollView style={s.scroll} contentContainerStyle={[s.scrollBody, width >= 600 && s.scrollWide]} keyboardShouldPersistTaps="handled">
        <View style={s.content}>
          <View style={s.pageHead}>{sidebar ? <View style={s.breadcrumb}><Text style={s.eyebrow}>{group}</Text>{parent ? <><ChevronRight size={13} color={p.muted} /><Text style={s.crumb}>Details</Text></> : null}</View> : null}<Text accessibilityRole="header" style={[s.title, width >= 600 && s.titleWide]}>{pageTitle ?? title}</Text>{subtitle ? <Text style={s.topSub}>{subtitle}</Text> : null}</View>
          {children}
        </View>
      </ScrollView>
      {!sidebar ? <View style={s.tabShell}><View style={s.tabs}>{tabs.map(([key, name]) => <NavItem key={key} area={key} label={name} active={key === area || (key === "more" && !tabs.some(([item]) => item === area))} mode="tab" />)}</View></View> : null}
    </View>
  </KeyboardAvoidingView></SafeAreaView>;
}

export function WorkspaceDirectory() {
  return <View style={s.directory}>{groups.map((group) => <View key={group.title} style={s.directoryGroup}><View style={s.directoryHead}><PackageOpen size={18} color={p.blue} /><Text accessibilityRole="header" style={s.toolHeading}>{group.title}</Text></View>{group.items.map(([key, label]) => <NavItem key={key} label={label} area={key} mode="directory" />)}</View>)}</View>;
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: p.surface }, layout: { flex: 1, flexDirection: "row" },
  sidebar: { width: 224, backgroundColor: p.navyDeep }, brand: { paddingHorizontal: 19, minHeight: 79, flexDirection: "row", alignItems: "center", gap: 11 },
  mark: { height: 38, width: 38, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: p.blue },
  mobileMark: { height: 31, width: 31, borderRadius: 8 },
  markText: { color: "white", fontFamily: f.bold, fontSize: 23 }, brandName: { color: "white", fontFamily: f.bold, fontSize: 23, letterSpacing: -0.7 },
  brandSub: { color: "#C1D5F0", fontFamily: f.semibold, fontSize: 12, letterSpacing: 1.2 },
  sideScroll: { paddingHorizontal: 12, paddingBottom: 14, gap: 14 }, group: { gap: 2 }, groupLabel: { color: "#ADC6E7", paddingHorizontal: 10, paddingVertical: 7, fontFamily: f.semibold, fontSize: 12, letterSpacing: 0.8 },
  nav: { minHeight: 44, borderRadius: 7, paddingHorizontal: 11, flexDirection: "row", gap: 10, alignItems: "center" },
  navLabel: { color: "#E6EFFC", fontSize: 14, fontFamily: f.semibold }, navActive: { backgroundColor: p.navySoft },
  sideEnd: { padding: 16, gap: 9, flexDirection: "row", alignItems: "center", borderTopWidth: 1, borderColor: p.navySoft }, sideDot: { width: 7, height: 7, borderRadius: 10, backgroundColor: p.mint },
  rail: { width: 80 }, railBrand: { justifyContent: "center", paddingHorizontal: 0, minHeight: 68 }, railScroll: { paddingHorizontal: 5, gap: 7 },
  railItem: { borderRadius: 9, minHeight: 61, alignItems: "center", justifyContent: "center", gap: 5 }, railLabel: { color: "#E6EFFC", fontSize: 14, fontFamily: f.semibold },
  main: { flex: 1, minWidth: 0, backgroundColor: p.canvas }, top: { minHeight: 60, paddingHorizontal: 14, flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: p.surface, borderBottomWidth: 1, borderColor: p.border },
  topWide: { paddingHorizontal: 28, minHeight: 68 }, topLeft: { flexDirection: "row", alignItems: "center", gap: 9, flex: 1, minWidth: 0 }, topName: { flex: 1, minWidth: 0, gap: 3 },
  identity: { width: 38, height: 38, borderRadius: 10, backgroundColor: p.blueSoft, alignItems: "center", justifyContent: "center" },
  topTitle: { color: p.ink, fontFamily: f.bold, fontSize: 15 }, topSub: { color: p.secondary, fontFamily: f.regular, fontSize: 14 },
  icon: { minHeight: 44, minWidth: 44, alignItems: "center", justifyContent: "center", borderRadius: 8 }, dot: { position: "absolute", top: 9, right: 10, width: 7, height: 7, backgroundColor: p.blue, borderRadius: 10 },
  scroll: { flex: 1 }, scrollBody: { padding: 14, paddingBottom: 28 }, scrollWide: { padding: 25, paddingBottom: 38 },
  content: { width: "100%", maxWidth: 1280, alignSelf: "center", gap: 16 }, pageHead: { paddingTop: 6, paddingBottom: 2, gap: 5 },
  breadcrumb: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 5 }, eyebrow: { fontFamily: f.semibold, color: p.blue, fontSize: 14, letterSpacing: 1.05 }, crumb: { fontFamily: f.semibold, color: p.muted, fontSize: 14 },
  title: { fontFamily: f.bold, color: p.ink, fontSize: 31, lineHeight: 38, letterSpacing: -1 }, titleWide: { fontSize: 39, lineHeight: 47, letterSpacing: -1.5 },
  tabShell: { backgroundColor: p.surface, borderTopWidth: 1, borderColor: p.border },
  tabs: { flexDirection: "row", width: "100%", maxWidth: 620, alignSelf: "center", paddingHorizontal: 5, paddingVertical: 4, gap: 2 },
  tab: { flex: 1, minHeight: 53, minWidth: 0, alignItems: "center", justifyContent: "center", gap: 2, borderRadius: 9 }, tabActive: { backgroundColor: p.surfaceSubtle },
  tabIcon: { paddingHorizontal: 10, paddingVertical: 2, borderRadius: 15 }, activeIcon: { backgroundColor: p.blueSoft },
  tabLabel: { color: p.secondary, fontFamily: f.semibold, fontSize: 12 }, tabLabelActive: { color: p.blue }, focus: { outlineWidth: 2, outlineStyle: "solid", outlineColor: p.focus },
  directory: { gap: 14, flexWrap: "wrap", flexDirection: "row", alignItems: "flex-start" },
  directoryGroup: { flexGrow: 1, flexBasis: 260, backgroundColor: p.surface, padding: 12, borderRadius: 15, borderWidth: 1, borderColor: p.border, minWidth: 0 },
  directoryHead: { flexDirection: "row", alignItems: "center", gap: 9, paddingHorizontal: 8, paddingVertical: 10, marginBottom: 3 },
  toolHeading: { color: p.navy, fontSize: 14, fontFamily: f.semibold, letterSpacing: 0.7 },
  tool: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 6, minHeight: 47, borderRadius: 8 },
  toolIcon: { width: 32, height: 32, alignItems: "center", justifyContent: "center", borderRadius: 8, backgroundColor: p.blueSoft },
  toolLabel: { flex: 1, minWidth: 0, color: p.ink, fontSize: 14, fontFamily: f.semibold },
});
