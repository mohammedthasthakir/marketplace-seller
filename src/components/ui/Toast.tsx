import { useEffect, useRef } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { palette as p, typefaces as f } from "../../theme/tokens";
import { AnimatedEntrance } from "./AnimatedEntrance";

export function Toast({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  const dismiss = useRef(onDismiss);
  dismiss.current = onDismiss;
  useEffect(() => {
    const timer = setTimeout(() => dismiss.current(), 6000);
    return () => clearTimeout(timer);
  }, [message]);
  return <AnimatedEntrance><View style={s.toast} accessibilityLiveRegion="polite">
    <Text style={s.marker}>✓</Text>
    <Text style={s.message}>{message}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel="Dismiss notification" onPress={onDismiss} style={s.close}>
      <Text style={s.closeText}>×</Text>
    </Pressable>
  </View></AnimatedEntrance>;
}

const s = StyleSheet.create({
  toast: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1, borderColor: "#B7E4CC", borderRadius: 12, backgroundColor: p.successSurface },
  marker: { color: p.success, fontFamily: f.bold, fontSize: 16 },
  message: { flex: 1, color: p.success, fontFamily: f.semibold, fontSize: 13, lineHeight: 19 },
  close: { minWidth: 36, minHeight: 36, alignItems: "center", justifyContent: "center" },
  closeText: { color: p.success, fontSize: 20 },
});
