import { useLocalSearchParams } from "expo-router";
import type { ComponentType } from "react";
import { retryMockStorage, useMockStorageIssue, useMockStore } from "../../adapters/local/store";
import { Actions, Button, CompactRowsContext, Copy, ErrorState, LoadingState, Panel } from "../../components/ui/demo";
import { Dashboard } from "../dashboard/Dashboard";
import { Notifications, Profile, Reviews, Security, Settings, Support } from "./Account";
import { Earnings, Payouts, Settlements, Tax } from "./Finance";
import { Orders, Returns, Shipments } from "./Fulfilment";
import { Branches, Catalogue, Inventory, Offers, Team } from "./Merchandise";
import { WorkspaceDirectory, WorkspaceFrame } from "./Frame";
import { links, type WorkspaceArea } from "./navigation";

const screens: Record<WorkspaceArea, ComponentType<{ id?: string; productId?: string }>> = {
  dashboard: Dashboard, catalogue: Catalogue, offers: Offers, branches: Branches, inventory: Inventory, team: Team,
  orders: Orders, shipments: Shipments, returns: Returns, earnings: Earnings, settlements: Settlements, payouts: Payouts,
  tax: Tax, support: Support, notifications: Notifications, profile: Profile, security: Security, reviews: Reviews, settings: Settings, more: WorkspaceDirectory,
};
export function MockWorkspace({ area, id }: { area: WorkspaceArea; id?: string }) {
  const { productId } = useLocalSearchParams<{ productId?: string }>();
  const hydrated = useMockStore((s) => s.hydrated);
  const signedIn = useMockStore((s) => s.auth.signedIn);
  const offlineSimulated = useMockStore((s) => s.offlineSimulated);
  const setOfflineSimulated = useMockStore((s) => s.setOfflineSimulated);
  const compact = useMockStore((s) => s.preferences.compactTables);
  const storageIssue = useMockStorageIssue((s) => s.issue);
  const Screen = screens[area];
  return <WorkspaceFrame area={area} parent={Boolean(id)}>
    {storageIssue === "read" ? <ErrorState title="Can’t open local data" body="Your saved workspace could not be read. Retry before making changes." action={<Button primary label="Retry" onPress={() => void retryMockStorage()} />} /> :
      !hydrated ? <LoadingState /> :
      offlineSimulated && (!signedIn || (area !== "settings" && area !== "more")) ? <ErrorState title="Simulated offline mode" body="Reconnect to resume demo workflows." action={<><Button primary label="Reconnect and retry" onPress={() => setOfflineSimulated(false)} />{signedIn ? <Button href="/settings" label="Scenario settings" /> : null}</>} /> :
      !signedIn ? <Panel title="Sign in to continue"><Copy>Start a local demo session.</Copy><Actions><Button primary href="/sign-in" label="Demo sign-in" /><Button href="/" label="Welcome" /></Actions></Panel> :
      <CompactRowsContext.Provider value={compact}>
        {storageIssue === "write" ? <ErrorState title="Changes aren’t saved yet" body="They’re visible in this session, but may be lost on restart." action={<Button primary label="Retry save" onPress={() => void retryMockStorage()} />} /> : null}
        <Screen key={`${area}:${id ?? ""}`} id={id} productId={productId} />
      </CompactRowsContext.Provider>}
  </WorkspaceFrame>;
}

export function RecordRoute() {
  const { area, id } = useLocalSearchParams<{ area: WorkspaceArea; id: string }>();
  return links.some(([value]) => value === area) && id ? <MockWorkspace area={area} id={id} /> : <MockWorkspace area="more" />;
}
