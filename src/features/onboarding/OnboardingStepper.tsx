import { useRef, useState, type ComponentRef } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { palette as p, typefaces as f } from "../../theme/tokens";
import { AnimatedEntrance } from "../../components/ui/AnimatedEntrance";
import { WorkspaceIllustration } from "../../components/ui/illustrations";

type Step<Path extends string> = { title: string; path: Path; complete?: boolean; accessible?: boolean };

export function OnboardingStepper<Path extends string>({ steps, current, onNavigate }: {
  steps: readonly Step<Path>[];
  current: number;
  onNavigate?: (path: Path) => void;
}) {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [trackWidth, setTrackWidth] = useState(0);
  const step = steps[current];
  return <AnimatedEntrance><View style={s.card}>
    <View style={s.heading}>
      <WorkspaceIllustration kind="setup" width={68} />
      <View style={s.headingCopy}>
        <Text style={s.eyebrow}>SELLER APPLICATION</Text>
        <Text style={s.title}>Your setup journey</Text>
      </View>
      <Text style={s.counter}>{current + 1} / {steps.length}</Text>
    </View>
    <View style={s.currentRow}>
      <View style={s.currentMarker}><Text style={s.currentNumber}>{current + 1}</Text></View>
      <View style={s.currentCopy}>
        <Text style={s.currentLabel}>CURRENT SECTION</Text>
        <Text style={s.currentTitle}>{step.title}</Text>
      </View>
    </View>
    <ScrollView ref={scroll} horizontal showsHorizontalScrollIndicator keyboardShouldPersistTaps="handled"
      onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)}
      contentContainerStyle={s.track} accessibilityLabel="Application sections">
      {steps.map((item, index) => {
        const active = index === current;
        const content = <><View style={[s.marker, item.complete && s.markerDone, active && s.markerActive]}><Text style={[s.number, (active || item.complete) && s.numberActive]}>{item.complete ? "✓" : index + 1}</Text></View>
          <Text style={[s.stepTitle, active && s.stepTitleActive]}>{item.title}</Text></>;
        return <View key={item.path} style={s.trackItem}
          onLayout={active ? (event) => scroll.current?.scrollTo({ x: Math.max(0, event.nativeEvent.layout.x - 16), animated: false }) : undefined}>
          {onNavigate && !active && item.accessible !== false ? <Pressable accessibilityRole="button" accessibilityLabel={`Go to ${item.title}`}
            onPress={() => onNavigate(item.path)} style={({ pressed }) => [s.step, pressed && s.pressed]}>{content}</Pressable>
            : <View accessible accessibilityLabel={`${item.title}${active ? ", current section" : ""}${item.complete ? ", complete" : ""}${item.accessible === false ? ", unavailable" : ""}`} style={s.step}>{content}</View>}
          {index < steps.length - 1 ? <View style={s.connector} /> : null}
        </View>;
      })}
    </ScrollView>
    {trackWidth > 0 && trackWidth < steps.length * 88 ? <Text style={s.hint}>Scroll to see all sections.</Text> : null}
    {steps.every((item) => item.complete === undefined) ? <Text style={s.hint}>Section order does not indicate completion.</Text> : null}
  </View></AnimatedEntrance>;
}

const s = StyleSheet.create({
  card: { backgroundColor: p.surfaceSubtle, borderWidth: 1, borderColor: p.border, borderRadius: 16, padding: 14, gap: 12 },
  heading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  headingCopy: { flex: 1, gap: 4 },
  eyebrow: { color: p.blue, fontFamily: f.semibold, fontSize: 10, letterSpacing: 1 },
  title: { color: p.ink, fontFamily: f.bold, fontSize: 16 },
  counter: { color: p.blue, backgroundColor: p.blueSoft, borderRadius: 999, overflow: "hidden", paddingHorizontal: 10, paddingVertical: 6, fontFamily: f.semibold, fontSize: 12 },
  currentRow: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: p.surface, borderRadius: 10, borderWidth: 1, borderColor: p.border, padding: 9 },
  currentMarker: { width: 36, height: 36, borderRadius: 9, backgroundColor: p.navy, alignItems: "center", justifyContent: "center" },
  currentNumber: { color: p.surface, fontFamily: f.bold, fontSize: 17 },
  currentCopy: { flex: 1, gap: 3 },
  currentLabel: { color: p.muted, fontFamily: f.semibold, fontSize: 10, letterSpacing: 0.8 },
  currentTitle: { color: p.ink, fontFamily: f.semibold, fontSize: 15 },
  track: { width: "100%", flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", paddingVertical: 2 },
  trackItem: { flex: 1, minWidth: 88, flexDirection: "row", alignItems: "flex-start", position: "relative" },
  step: { flex: 1, minHeight: 62, alignItems: "center", gap: 7, borderRadius: 8 },
  marker: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: p.borderStrong, backgroundColor: p.surface },
  markerActive: { backgroundColor: p.blue, borderColor: p.blue },
  markerDone: { backgroundColor: p.success, borderColor: p.success },
  number: { color: p.secondary, fontFamily: f.semibold, fontSize: 12 },
  numberActive: { color: p.surface },
  stepTitle: { color: p.secondary, fontFamily: f.regular, fontSize: 11, lineHeight: 15, textAlign: "center" },
  stepTitleActive: { color: p.blue, fontFamily: f.semibold },
  connector: { position: "absolute", right: -9, top: 14, width: 18, height: 1, backgroundColor: p.borderStrong },
  pressed: { opacity: 0.65 },
  hint: { color: p.secondary, fontFamily: f.regular, fontSize: 12, lineHeight: 17 },
});
