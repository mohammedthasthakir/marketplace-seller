import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { Link, type Href } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import Constants from "expo-constants";
import { ArrowLeft, ArrowRight, Bell, Boxes, ChevronRight, CircleHelp, ClipboardList, Grid2X2, House, LockKeyhole, Menu, Settings2, Store } from "lucide-react-native";
import { ActivityIndicator, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getBusinessLines } from "../../api/application";
import { ApiError } from "../../api/client";
import { uuid } from "../../api/liveOperations";
import { palette, space, typefaces } from "../../theme/tokens";
import { getHealth, getPublicReference, validRecordId } from "../../api/operations";
import { restoreCustomer, useAccess } from "../../auth";
import { getOffers, getProducts } from "../../api/sellerReads";
import { offerStatus } from "../../api/workspace";
import { Action, Notice, useRequest } from "../Entry";
import { modules, primary, type Area, type DetailArea } from "./modules";
import { OfferWorkflow } from "./OfferWorkflow";
import { Branches, Inventory, Team } from "./StockBranches";
import { Orders, Returns } from "./Fulfilment";
import { Earnings, Payouts, Settlements, Tax } from "./Finance";
import { Analytics, Notifications, Profile, Reviews, Security, Support } from "./Account";
import { APP_CONFIG } from "../../config/app-config";
import { useEffectiveConfiguration } from "../../config/ConfigurationProvider";
import { getSearchSettings } from "../../config/effective";
import { checkAppVersion, recordUpdatePrompt, safeUpdateUrl, type AppVersionResponse } from "../../api/appVersion";
import { MockWorkspace } from "../../features/workspace/Workspace";
import { LiveDashboard } from "../../features/dashboard/Dashboard";
import { WorkspaceDirectory, WorkspaceLayout } from "../../features/workspace/Frame";
import { Button as StyledButton, Copy as StyledCopy, FieldCell, FieldGrid, Input, Panel, Rows, Select } from "../../components/ui/demo";

const { blue, navy, secondary: muted } = palette;
const icons = [House, ClipboardList, Grid2X2, Boxes, Menu];
const sidebar = [
  ["Workspace", ["dashboard", "catalogue", "offers", "branches", "inventory", "reviews"]],
  ["Fulfilment", ["orders", "returns"]],
  ["Finance", ["earnings", "settlements", "payouts", "tax"]],
  ["Account", ["team", "support", "notifications", "profile", "security", "settings"]],
] as const;

export function path(area: Area): Href { return `/${area}` as Href; }

export function Nav({ to, label, icon, current, light = false }: { to: Href; label: string; icon?: typeof House; current?: boolean; light?: boolean }) {
  const [focus, setFocus] = useState(false);
  if (APP_CONFIG.dataMode !== "MOCK") return <StyledButton href={to} label={label} icon={icon} selected={current} />;
  const Icon = icon;
  return <Link href={to} asChild>
    <Pressable accessibilityRole="link" accessibilityState={{ selected: current }} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
      style={({ pressed }) => [styles.nav, light && styles.navLight, current && (light ? styles.selectedLight : styles.selected), pressed && styles.pressed, focus && styles.focus]}>
      {Icon ? <Icon size={18} color={light ? blue : "#fff"} accessibilityElementsHidden /> : null}
      <Text style={[styles.navText, styles.shrink, light && styles.dark]}>{label}</Text>
      {light && !Icon ? <ChevronRight size={16} color={blue} /> : null}
    </Pressable>
  </Link>;
}

export function Card({ title, children }: { title: string; children: ReactNode }) {
  return APP_CONFIG.dataMode === "MOCK"
    ? <View style={styles.card}><Text accessibilityRole="header" style={styles.cardTitle}>{title}</Text>{children}</View>
    : <Panel title={title}>{children}</Panel>;
}

export function Copy({ children }: { children: ReactNode }) {
  return APP_CONFIG.dataMode === "MOCK" ? <Text style={styles.copy}>{children}</Text> : <StyledCopy>{children}</StyledCopy>;
}

function Status({ children, error = false }: { children: ReactNode; error?: boolean }) {
  return <Text accessibilityRole={error ? "alert" : undefined} accessibilityLiveRegion="polite" style={[styles.status, error && styles.error]}>{children}</Text>;
}

export function Button({ label, action }: { label: string; action: () => void }) {
  const [focus, setFocus] = useState(false);
  if (APP_CONFIG.dataMode !== "MOCK") return <StyledButton label={label} onPress={action} />;
  return <Pressable onPress={action} accessibilityRole="button" onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
    style={({ pressed }) => [styles.button, pressed && styles.pressed, focus && styles.focus]}><Text style={styles.navText}>{label}</Text></Pressable>;
}

export function Frame({ area, title, subtitle, children, parent, blocked, developmentAreas }: { area: Area; title: string; subtitle: string; children: ReactNode; parent?: Href; blocked: boolean; developmentAreas?: readonly Area[] }) {
  const { width } = useWindowDimensions();
  const desktop = width >= 1000;
  const customer = useAccess((state) => state.customer);
  const target = (item: Area) => developmentAreas ? `/development/${item}` as Href : path(item);
  const visible = (item: Area) => !developmentAreas || developmentAreas.includes(item);
  return <SafeAreaView style={styles.safe}>
    <View style={styles.frame}>
      {desktop ? <View style={styles.sidebar}>
        <View style={styles.brand}><View style={styles.mark}><Text style={styles.markText}>P</Text></View><View><Text style={styles.brandName}>partlane</Text><Text style={styles.brandTag}>SELLER</Text></View></View>
        <ScrollView contentContainerStyle={styles.sideScroll}>
          {sidebar.filter(([, items]) => items.some(visible)).map(([group, items]) => <View key={group} style={styles.navGroup}>
            <Text style={styles.groupLabel}>{group}</Text>
            {items.filter(visible).map((item) => <Nav key={item} to={target(item)} label={modules[item].title} current={area === item} />)}
          </View>)}
        </ScrollView>
      </View> : null}
      <View style={styles.main}>
        <View style={styles.top}>
          <Nav to={parent ?? target("dashboard")} label={parent ? "Back to list" : "Partlane Seller"} icon={parent ? ArrowLeft : Store} light />
          <View style={styles.topRight}>
            {developmentAreas ? <Nav label="Exit demo" to="/" light /> : desktop ? <Nav label="Support" icon={CircleHelp} to={target("support")} light /> : null}
            <Nav to={target("notifications")} label={desktop && !developmentAreas ? "Notifications" : "Inbox"} icon={Bell} light />
          </View>
        </View>
        <ScrollView contentContainerStyle={[styles.scroll, { padding: desktop ? space.xl : space.md }]} keyboardShouldPersistTaps="handled">
          <View style={styles.content}>
            <View style={styles.hero}>
              <Text style={styles.kicker}>{modules[area].section.toUpperCase()} · {developmentAreas ? "DEVELOPMENT DATA" : "SELLER API"}</Text>
              <Text accessibilityRole="header" style={styles.title}>{title}</Text><Text style={styles.subtitle}>{subtitle}</Text>
            </View>
            {blocked ? <View style={styles.banner}>
              <LockKeyhole size={21} color={navy} />
              <View style={styles.bannerText}>
                <Text style={styles.cardTitle}>Seller access required</Text>
                <Copy>{customer ? "Applicant access is limited to the seller application." : "Sign in with an approved seller membership to load operational data."}</Copy>
              </View>
              <Nav to={customer ? "/apply" : "/sign-in"} label={customer ? "Application" : "Seller sign-in"} light />
            </View> : null}
            {children}
          </View>
        </ScrollView>
        {!desktop ? <View style={styles.tabs}>{primary.map(([item, label], i) => {
          if (!visible(item)) return null;
          const Icon = icons[i];
          const current = area === item || (item === "more" && !primary.some(([candidate]) => candidate === area));
          return <Link key={item} href={target(item)} asChild><Pressable accessibilityRole="link" accessibilityState={{ selected: current }}
            style={({ pressed }) => [styles.tab, current && styles.selectedLight, pressed && styles.pressed]}>
            <Icon size={20} color={blue} /><Text style={styles.tabText}>{label}</Text>
          </Pressable></Link>;
        })}</View> : null}
      </View>
    </View>
  </SafeAreaView>;
}

function queryError(error: Error) {
  if (!(error instanceof ApiError)) return "The request could not be completed.";
  if (error.status === 403) return "Permission denied.";
  return `${error.message}${error.requestId ? ` Request ID: ${error.requestId}` : ""}`;
}

function CatalogueReferences() {
  const [code, setCode] = useState<string>();
  const [categoryId, setCategoryId] = useState<string>();
  const [brandId, setBrandId] = useState<string>();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(1);
  const [expanded, setExpanded] = useState<string>();
  const sellerId = useAccess((state) => state.sellerId);
  const config = useEffectiveConfiguration();
  const searchSettings = getSearchSettings(config.configuration ?? undefined);
  const searchTooShort = search.trim().length > 0 && search.trim().length < searchSettings.minimumCharacters;
  const products = useQuery({ queryKey: ["seller", sellerId, "products", code, filter, categoryId, brandId, page, searchSettings.pageSize],
    enabled: Boolean(sellerId), queryFn: ({ signal }) => getProducts({ search: filter, businessLineCode: code, categoryId, brandId, page, limit: searchSettings.pageSize }, signal) });
  const refs = useQuery({ queryKey: ["reference", "business-lines"], queryFn: ({ signal }) => getBusinessLines(signal) });
  return <>
    <Panel title="Find products" action={<StyledButton label="Create product" disabled />}>
      <Copy>Master product creation is managed by Partlane.</Copy>
      <FieldGrid><FieldCell><Input label="Search products" placeholder="Product name or part number" value={search} onChangeText={setSearch} maxLength={120} /></FieldCell>
        <FieldCell><Select label="Business line" value={code ?? ""} disabled={!refs.data}
          options={[{ value: "", label: "All business lines" }, ...(refs.data ?? []).map((row) => ({ value: row.code, label: row.name }))]}
          change={(value) => { setCode(value || undefined); setPage(1); }} /></FieldCell>
        <FieldCell><Reference label="Category" kind="categories" value={categoryId} select={(id) => { setCategoryId(id); setPage(1); }} /></FieldCell>
        <FieldCell><Reference label="Brand" kind="brands" value={brandId} select={(id) => { setBrandId(id); setPage(1); }} /></FieldCell></FieldGrid>
      {sellerId
        ? searchTooShort
          ? <Status error>Enter at least {searchSettings.minimumCharacters} characters to search.</Status>
          : <Button label="Search catalogue" action={() => { setFilter(search.trim()); setPage(1); }} />
        : <Copy>Sign in as a seller to search master products.</Copy>}
      {config.error ? <View>
        <Status error>{config.stale
          ? "Server configuration is stale; cached public search settings remain in use."
          : "Server configuration is unavailable; safe search defaults remain in use."}</Status>
        <Button label="Retry configuration" action={() => void config.refresh()} />
      </View> : null}
      {refs.isPending ? <ActivityIndicator accessibilityLabel="Loading business lines" color={blue} /> : null}
      {refs.error ? <><Status error>{queryError(refs.error)}</Status><Button label="Retry business lines" action={() => void refs.refetch()} /></> : null}
      {refs.data?.length === 0 ? <Status>No business lines returned.</Status> : null}
    </Panel>
    {sellerId ? <Card title="Master products">
      {products.isFetching ? <ActivityIndicator color={blue} accessibilityLabel="Loading products" /> : null}
      {products.error ? <><Status error>{queryError(products.error)}</Status><Button label="Retry products" action={() => void products.refetch()} /></> : null}
      {products.data && <Rows paginate={false} rows={products.data.items.map((row) => ({ id: row.id, title: row.name, sub: row.sku, icon: Boxes }))}
        action={(id) => setExpanded(expanded === id ? undefined : id)}
        empty={{ title: "No products found", body: "No master products match these filters." }} />}
      {products.data?.items.filter((row) => row.id === expanded).map((row) => <View key={row.id} style={styles.stack}>
        <Copy>{row.shortDescription ?? "No description returned."}</Copy>
        <Nav to={{ pathname: "/offers/create", params: { productId: row.id } }} label="Prepare offer for this product" icon={ArrowRight} light />
      </View>)}
      {products.data ? <Pager page={page} totalPages={products.data.pagination.totalPages} select={setPage} /> : null}
    </Card> : null}
  </>;
}

function Reference({ label, kind, value, select }: {
  label: string; kind: "categories" | "brands"; value?: string; select: (id?: string) => void;
}) {
  const query = useQuery({ queryKey: ["reference", kind], queryFn: ({ signal }) => getPublicReference(kind, signal) });
  return <View style={styles.stack}>
    <Select label={label} value={value ?? ""} disabled={!query.data}
      options={[{ value: "", label: `All ${kind}` }, ...(query.data ?? []).map((entry) => ({ value: entry.id, label: entry.name }))]}
      change={(id) => select(id || undefined)} />
    {query.isPending ? <ActivityIndicator color={blue} accessibilityLabel={`Loading ${kind}`} /> : null}
    {query.data?.length === 0 && <Status>No {kind} returned by the API.</Status>}
    {query.error ? <><Status error>{queryError(query.error)}</Status><Button label={`Retry ${kind}`} action={() => void query.refetch()} /></> : null}
  </View>;
}

export function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const [focus, setFocus] = useState(false);
  return <Pressable accessibilityRole="radio" accessibilityState={{ checked: active }} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
    onPress={onPress} style={[styles.chip, active && styles.selectedLight, focus && styles.focus]}>
    <Text style={styles.label}>{label}</Text>
  </Pressable>;
}

function Pager({ page, totalPages, select }: { page: number; totalPages: number; select: (value: number) => void }) {
  return <View style={styles.chips}>
    {page > 1 ? <Button label="Previous page" action={() => select(page - 1)} /> : null}
    {totalPages > 0 ? <Copy>Page {page} of {totalPages}</Copy> : null}
    {page < totalPages ? <Button label="Next page" action={() => select(page + 1)} /> : null}
  </View>;
}

function SellerOffers() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<(typeof offerStatus.options)[number]>();
  const sellerId = useAccess((state) => state.sellerId);
  const offers = useQuery({ queryKey: ["seller", sellerId, "offers", page, status], enabled: Boolean(sellerId), queryFn: ({ signal }) => getOffers({ page, status }, signal) });
  if (!sellerId) return null;
  return <Panel title="Offers" action={<StyledButton label="Create offer" href="/offers/create" primary />}>
    <Select label="Offer status" value={status ?? ""}
      options={[{ value: "", label: "All statuses" }, ...offerStatus.options.map((value) => ({ value, label: value.replaceAll("_", " ") }))]}
      change={(value) => { setStatus(value ? offerStatus.parse(value) : undefined); setPage(1); }} />
    {offers.isFetching ? <ActivityIndicator color={blue} accessibilityLabel="Loading offers" /> : null}
    {offers.error ? <><Status error>{queryError(offers.error)}</Status><Button label="Retry offers" action={() => void offers.refetch()} /></> : null}
    {offers.data && <Rows paginate={false} rows={offers.data.items.map((row) => ({ id: row.id, title: row.titleOverride ?? row.product.name,
      sub: row.sellerSku, value: `${row.currency} ${row.price}`, status: row.status }))}
      href={(offerId) => ({ pathname: "/offers/[offerId]", params: { offerId, page: String(page), ...(status ? { status } : {}) } })}
      empty={{ title: "No offers found", body: "No offers were returned for this page." }} />}
    {offers.data ? <Pager page={page} totalPages={offers.data.pagination.totalPages} select={setPage} /> : null}
  </Panel>;
}

function AppSettings() {
  const health = useQuery({ queryKey: ["reference", "health"], queryFn: ({ signal }) => getHealth(signal), staleTime: 30_000 });
  return <>
    <Card title="API connection">
      {health.isFetching ? <ActivityIndicator color={blue} accessibilityLabel="Checking API connection" /> : null}
      {health.error ? <Status error>{queryError(health.error)}</Status> : null}
      {health.data ? <><Copy>API response: {health.data.status} · Database: {health.data.database} · Cache: {health.data.redis}</Copy>
        <Copy>Server timestamp: {health.data.timestamp}</Copy><Copy>This check does not verify seller permissions, SMS or uploads.</Copy></> : null}
      <Button label="Check connection" action={() => { if (!health.isFetching) void health.refetch(); }} />
    </Card>
    <Card title="About this app">
      <Copy>Partlane Seller · Version {Constants.expoConfig?.version ?? "unavailable"}</Copy>
      <Copy>No mock fallback. Web sessions are cleared when the browser reloads.</Copy>
      <Nav to={path("profile")} label="Seller profile" icon={Store} light />
      <Nav to={path("security")} label="Security and sessions" icon={LockKeyhole} light />
      <Nav to={path("notifications")} label="Notifications and preferences" icon={Settings2} light />
    </Card>
    <AppVersionPolicy />
  </>;
}

function AppVersionPolicy() {
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string>();
  const [result, setResult] = useState<AppVersionResponse>();
  const lock = useRef(false);
  const platform = Platform.OS === "android" ? "ANDROID" : Platform.OS === "ios" ? "IOS" : "WEB";
  const installedVersion = Constants.expoConfig?.version;
  const configuredBuild = Platform.OS === "ios"
    ? Constants.expoConfig?.ios?.buildNumber
    : Platform.OS === "android" ? Constants.expoConfig?.android?.versionCode : undefined;
  const buildNumber = configuredBuild === undefined ? undefined : String(configuredBuild);

  async function check() {
    if (lock.current) return;
    lock.current = true;
    setChecking(true);
    setError(undefined);
    setResult(undefined);
    try {
      if (!installedVersion) throw new ApiError("The installed app version is unavailable.");
      const policy = await checkAppVersion({ platform, installedVersion, buildNumber });
      setResult(policy);
      if (policy.updateRequired || policy.updateAvailable) {
        try {
          await recordUpdatePrompt({ platform, installedVersion, latestVersion: policy.latestVersion });
        } catch {
          setError("The update information is available, but the prompt event could not be recorded.");
        }
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not check the app release policy.");
    } finally {
      lock.current = false;
      setChecking(false);
    }
  }

  async function openUpdate() {
    const url = result?.downloadUrl ? safeUpdateUrl(result.downloadUrl) : undefined;
    if (!url) {
      setError(result?.downloadUrl
        ? "The server returned a download link that cannot be opened safely."
        : "No download link was returned. Contact Partlane support for the required update.");
      return;
    }
    try {
      await Linking.openURL(url);
    } catch {
      setError("Could not open the update link. Check connectivity and try again.");
    }
  }

  return <Card title="App release policy">
    <Action label={checking ? "Checking release policy…" : "Check for app updates"} disabled={checking} onPress={() => void check()} />
    {error ? <Notice text={error} error /> : null}
    {result ? <>
      <Copy>{result.updateRequired ? "An update is required by server policy."
        : result.updateAvailable ? "A recommended update is available."
          : "No update is currently required."}</Copy>
      {result.latestVersion ? <Copy>Latest version: {result.latestVersion}</Copy> : null}
      {result.minimumSupportedVersion ? <Copy>Minimum supported version: {result.minimumSupportedVersion}</Copy> : null}
      {result.updateMessage ? <Copy>{result.updateMessage}</Copy> : null}
      {result.releaseNotes.map((note) => <Copy key={`${note.locale}:${note.title}`}>{note.title} · {note.content}</Copy>)}
      {(result.updateRequired || result.updateAvailable) ? <Action label="Open update download" onPress={() => void openUpdate()} /> : null}
    </> : null}
  </Card>;
}

const live: Partial<Record<Area, ComponentType<{ id?: string }>>> = {
  branches: Branches, inventory: Inventory, team: Team, orders: Orders, returns: Returns,
  earnings: Earnings, settlements: Settlements, payouts: Payouts, tax: Tax, support: Support,
  notifications: Notifications, profile: () => <Profile />, security: Security, reviews: Reviews,
};

type WorkspaceProps = { area: Area; record?: unknown; detail?: DetailArea; create?: boolean };
export function Workspace(props: WorkspaceProps) {
  return APP_CONFIG.dataMode === "MOCK" ? <MockWorkspace area={props.area} id={props.create ? "new" : props.detail && typeof props.record === "string" ? props.record : undefined} /> : <RemoteWorkspace {...props} />;
}
function RemoteWorkspace({ area, record, detail, create }: WorkspaceProps) {
  const module = modules[area];
  const sellerId = useAccess((state) => state.sellerId);
  const session = useRequest();
  useEffect(() => { void session.run(restoreCustomer); }, []);
  const invalid = Boolean(detail && (!validRecordId(record) || !uuid.safeParse(record).success));
  const Live = live[area];
  const customer = useAccess((state) => state.customer);
  const blocked = !sellerId && area !== "more" && area !== "settings";
  return <WorkspaceLayout area={area} title={invalid ? "Invalid record link" : create ? "Prepare a seller offer" : detail ? `${module.title} detail` : module.title}
    subtitle={module.subtitle} parent={Boolean(detail || create)}>
    {blocked ? <View style={styles.banner}>
      <LockKeyhole size={21} color={navy} />
      <View style={styles.bannerText}><Text style={styles.cardTitle}>Seller access required</Text>
        <Copy>{customer ? "Applicant access is limited to the seller application." : "Sign in with an approved seller membership to load operational data."}</Copy></View>
      <Nav to={customer ? "/apply" : "/sign-in"} label={customer ? "Application" : "Seller sign-in"} light />
    </View> : null}
    {session.error ? <Status error>{session.error}</Status> : null}
    {invalid ? <Status error>This link does not contain a valid record identifier.</Status> : <>
      {area === "settings" ? <AppSettings /> : null}
      {area === "more" ? <WorkspaceDirectory /> : null}
      {area === "dashboard" ? <LiveDashboard /> : null}
      {area === "dashboard" && sellerId ? <><Profile widget /><Analytics /></> : null}
      {area === "catalogue" ? <CatalogueReferences /> : null}
      {area === "offers" && !detail && !create ? <SellerOffers /> : null}
      {area === "offers" && sellerId && (detail || create) ? <Card title={detail ? "Selected offer" : "New seller offer"}><OfferWorkflow id={detail ? String(record) : undefined} /></Card> : null}
      {sellerId && Live ? <Live key={`${sellerId}:${String(record)}`} id={detail ? String(record) : undefined} /> : null}
    </>}
  </WorkspaceLayout>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.canvas },
  frame: { flex: 1, flexDirection: "row" },
  sidebar: { width: 230, backgroundColor: navy },
  sideScroll: { paddingHorizontal: 12, paddingBottom: 24, gap: 16 },
  navGroup: { gap: 2 },
  groupLabel: { color: "#a9d9e5", fontFamily: "Inter_600SemiBold", textTransform: "uppercase", padding: 8, fontSize: 14 },
  brand: { padding: 20, flexDirection: "row", gap: 12, alignItems: "center" },
  mark: { backgroundColor: "#fff", width: 44, height: 44, borderRadius: 11, alignItems: "center", justifyContent: "center", transform: [{ skewX: "-5deg" }] },
  markText: { color: navy, fontFamily: "Inter_800ExtraBold", fontSize: 26 },
  brandName: { color: "#fff", fontSize: 22, fontFamily: "Inter_800ExtraBold" },
  brandTag: { color: "#77d7c0", fontSize: 14, letterSpacing: 2, fontFamily: "Inter_600SemiBold" },
  main: { flex: 1, minWidth: 0 },
  top: { minHeight: 56, paddingHorizontal: 12, paddingVertical: 4, backgroundColor: "#fff", flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, borderBottomWidth: 1, borderColor: "#dbe5ef" },
  topRight: { flexDirection: "row", gap: 8 },
  scroll: { alignItems: "center" },
  content: { width: "100%", maxWidth: 1260, gap: 16 },
  hero: { backgroundColor: navy, borderRadius: 16, padding: 24, gap: 8 },
  kicker: { color: "#88e0cb", fontFamily: "Inter_600SemiBold", fontSize: 14, letterSpacing: 1.5 },
  title: { color: "#fff", fontFamily: "Inter_800ExtraBold", fontSize: 30 },
  subtitle: { color: "#e3eeff", fontFamily: "Inter_400Regular", fontSize: 16, lineHeight: 24 },
  banner: { flexDirection: "row", flexWrap: "wrap", gap: 12, padding: 16, backgroundColor: "#e8f1fc", borderRadius: 12, alignItems: "center" },
  bannerText: { flex: 1, minWidth: 180, gap: 3 },
  card: { backgroundColor: palette.surface, borderRadius: 14, borderColor: palette.border, borderWidth: 1, padding: space.md, gap: 12 },
  metric: { color: navy, fontFamily: typefaces.bold, fontSize: 26, fontVariant: ["tabular-nums"] },
  cardTitle: { color: navy, fontFamily: "Inter_800ExtraBold", fontSize: 17 },
  copy: { color: muted, fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 22 },
  label: { color: navy, fontFamily: "Inter_600SemiBold", fontSize: 14 },
  nav: { minHeight: 44, borderWidth: 2, borderColor: "transparent", borderRadius: 8, padding: 8, flexDirection: "row", alignItems: "center", gap: 8 },
  navLight: { backgroundColor: "#fff", borderColor: "#dbe5ef", justifyContent: "space-between" },
  navText: { color: "#fff", fontFamily: "Inter_600SemiBold", fontSize: 14 },
  dark: { color: navy },
  selected: { backgroundColor: "#184d8d" },
  selectedLight: { backgroundColor: "#e3efff" },
  pressed: { borderColor: blue },
  focus: { borderColor: palette.focus },
  shrink: { flexShrink: 1 },
  tabs: { flexDirection: "row", borderTopWidth: 1, borderColor: "#dbe5ef", backgroundColor: "#fff" },
  tab: { flex: 1, minHeight: 54, alignItems: "center", justifyContent: "center", padding: 2, gap: 2, borderWidth: 2, borderColor: "transparent" },
  tabText: { color: navy, fontFamily: "Inter_600SemiBold", fontSize: 14, textAlign: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  stack: { gap: 12 },
  tile: { flexGrow: 1, flexBasis: 180, minWidth: 0 },
  button: { alignSelf: "flex-start", minHeight: 44, justifyContent: "center", backgroundColor: blue, borderWidth: 2, borderColor: "transparent", borderRadius: 8, padding: 8 },
  status: { backgroundColor: "#eef4fc", padding: 10, borderRadius: 8, color: navy, fontSize: 14, lineHeight: 20 },
  error: { backgroundColor: "#fff0ef", color: "#8a2122" },
  input: { minHeight: 48, borderWidth: 1, borderColor: "#7989a0", borderRadius: 8, padding: 10, color: navy, fontSize: 16 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { minHeight: 44, justifyContent: "center", borderWidth: 2, borderColor: "#9cabbe", paddingHorizontal: 10, borderRadius: 8 },
});
