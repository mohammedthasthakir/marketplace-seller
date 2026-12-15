import { useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import Svg, { Circle, Ellipse, G, Path, Rect } from "react-native-svg";
import { palette as p } from "../../theme/tokens";

const ink = "#193B59";
const steel = "#A6C2D9";
const pale = "#D7E7F4";
const mint = "#91D8C9";

function PartDrawing({ category = "" }: { category?: string }) {
  if (/BRAKE|CLUTCH|BEARINGS|TWO_WHEELER/i.test(category)) return <>
    <Ellipse cx="45" cy="32" rx="22" ry="21" fill={steel} />
    <Circle cx="43" cy="30" r="20" fill={pale} /><Circle cx="43" cy="30" r="12" fill={steel} /><Circle cx="43" cy="30" r="5" fill={p.surface} />
    <Path d="M46 10c8 0 15 5 18 11l-9 5c-2-4-6-6-10-6Z" fill={mint} />
    <Path d="M43 22v.5m8 7.5h.5M43 38v.5M35 30h.5" strokeWidth="3" />
  </>;
  if (/LIGHTING/i.test(category)) return <><Path d="M16 39c7-13 17-19 23-21l23 4c4 5 5 12 1 19l-36 6Z" fill={steel} /><Path d="m16 35 21-16 26 3-5 15-32 7Z" fill={pale} /><Path d="m30 38 8-12 17 1-4 7Z" fill={mint} /><Path d="M64 22l7-5m-5 12h8m-10 7 7 4" stroke="#4D728F" /></>;
  if (/FLUIDS_BATT/i.test(category)) return <><Path d="M28 20h15l12 7v22H25V26Z" fill={steel} /><Path d="M23 17h14l9 5h8v25H21V23Z" fill={pale} /><Path d="M25 11h13v7H25Z" fill={mint} /><Rect x="28" y="27" width="19" height="12" rx="3" fill={mint} /><Path d="M33 33h9" /></>;
  if (/FILTERS|COOLING|ELECTRICAL/i.test(category)) return <>
    <Rect x="25" y="17" width="35" height="31" rx="6" fill={steel} /><Rect x="21" y="13" width="35" height="31" rx="5" fill={pale} />
    <Path d="M28 20v16m6-16v16m6-16v16m6-16v16m5-16v16" stroke="#4D728F" />
    <Path d="M22 13h33v6H22Z" fill={mint} />
  </>;
  if (category) return <G rotation={-29} origin="40,31">
    <Path d="M12 30h13m30 0h14M69 26v8" />
    <Rect x="24" y="21" width="32" height="18" rx="5" fill={pale} />
    <Path d="M31 22v16m6-16v16m6-16v16m6-16v16" stroke="#4D728F" />
    <Circle cx="11" cy="30" r="5" fill={mint} />
  </G>;
  return <><Path d="m19 21 21-10 21 10v22L40 53 19 43Z" fill={pale} /><Path d="m19 21 21 10 21-10M40 31v22m-10-37 21 10v8" /><Path d="m45 39 10-5v6l-10 5Z" fill={mint} /></>;
}

export function PartThumbnail({ uri, category, large = false }: { uri?: string; category?: string; large?: boolean }) {
  const [failed, setFailed] = useState<string>();
  return <View style={[s.thumb, large && s.large]}>
    {uri && failed !== uri ? <Image source={{ uri }} accessibilityLabel="Product photo" onError={() => setFailed(uri)} resizeMode="cover" style={StyleSheet.absoluteFill} /> :
      <Svg width="100%" height="100%" viewBox="0 0 80 64" accessibilityLabel="Illustrative part preview">
        <Ellipse cx="40" cy="52" rx="27" ry="5" fill="#DCE8F2" /><G stroke={ink} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><PartDrawing category={category} /></G>
      </Svg>}
  </View>;
}

export function WorkspaceIllustration({ kind = "parcel", color = p.blue, width = 112 }: { kind?: "parcel" | "setup" | "success"; color?: string; width?: number }) {
  return <Svg width={width} height={width * 76 / 112} viewBox="0 0 112 76" accessible={false}>
    <Ellipse cx="56" cy="67" rx="38" ry="5" fill="#DCE8F2" />
    <Circle cx="56" cy="37" r="29" fill={p.blueSoft} />
    <Path d="M15 25h10m-5-5v10m67 23h10m-5-5v10M88 14h7m-3.5-3.5v7" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
    <G stroke={ink} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round">
      {kind === "parcel" ? <><Path d="m32 34 24-12 24 12v22L56 68 32 56Z" fill={pale} /><Path d="m32 34 24 12 24-12M56 46v22m-12-40 24 12v9" /><Path d="m40 48 8 4" /></> :
        <><Rect x="35" y="14" width="39" height="49" rx="7" fill={p.surface} /><Path d="M45 28h18M45 37h13M45 46h9" stroke={color} /><Circle cx="73" cy="53" r="13" fill={mint} /><Path d={kind === "success" ? "m67 53 4 4 7-8" : "M68 53h10m-5-5v10"} /></>}
    </G>
  </Svg>;
}

export function SellerIllustration() {
  return <Svg width="100%" height={220} viewBox="0 0 360 220" accessible={false}>
    <Circle cx="180" cy="106" r="95" fill="#263F61" />
    <Circle cx="180" cy="106" r="72" fill="#314F72" />
    <Ellipse cx="180" cy="193" rx="125" ry="13" fill="#0B1B31" opacity={0.45} />
    <Rect x="73" y="58" width="214" height="128" rx="12" fill="#F2F7FC" />
    <Path d="M66 74h228l-13-31H79Z" fill="#8EDBCA" />
    <Path d="M66 74h228v9c0 11-19 15-28 4-9 11-24 11-33 0-9 11-24 11-33 0-9 11-24 11-33 0-9 11-24 11-33 0-9 11-24 11-33 0-9 11-25 7-25-4Z" fill="#D6F2EA" />
    <Rect x="91" y="103" width="77" height="63" rx="5" fill="#D9E9F5" />
    <Path d="M129 103v63M91 134h77" stroke="#A7C2D8" strokeWidth="3" />
    <Rect x="194" y="98" width="69" height="88" rx="5" fill="#244467" />
    <Rect x="202" y="106" width="53" height="65" rx="3" fill="#BCE4DA" />
    <Circle cx="247" cy="142" r="3" fill="#244467" />
    <Rect x="100" y="48" width="81" height="18" rx="5" fill="#183653" />
    <Path d="M112 57h56" stroke="#8EDBCA" strokeWidth="3" strokeLinecap="round" />
    <Path d="m51 148 24-11 24 11v27l-24 11-24-11Z" fill="#B7D7E8" stroke="#183653" strokeWidth="2" strokeLinejoin="round" />
    <Path d="m51 148 24 11 24-11M75 159v27m-12-43 24 11" stroke="#183653" strokeWidth="2" />
    <Circle cx="292" cy="160" r="28" fill="#8EDBCA" />
    <Circle cx="292" cy="160" r="18" fill="#244467" />
    <Circle cx="292" cy="160" r="8" fill="#C5EBE1" />
    <Path d="M38 52h14m-7-7v14m260-15h14m-7-7v14M315 105h10" stroke="#9DE4D2" strokeWidth="2" strokeLinecap="round" />
  </Svg>;
}

const s = StyleSheet.create({
  thumb: { width: 50, height: 46, borderRadius: 11, overflow: "hidden", backgroundColor: "#EDF4FA" },
  large: { width: 172, height: 132, borderRadius: 18 },
});
