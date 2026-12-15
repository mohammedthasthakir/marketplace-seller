import { useEffect, useRef, type ReactNode } from "react";
import { AccessibilityInfo, Animated, Platform } from "react-native";

export function AnimatedEntrance({ children }: { children: ReactNode }) {
  const progress = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    let active = true;
    let preferenceChanged = false;
    let animation: Animated.CompositeAnimation | undefined;
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", (reduced) => {
      preferenceChanged = true;
      if (reduced) { animation?.stop(); progress.setValue(1); }
    });
    void AccessibilityInfo.isReduceMotionEnabled().then((reduced) => {
      if (!active || preferenceChanged || reduced) return;
      progress.setValue(0);
      animation = Animated.timing(progress, { toValue: 1, duration: 280, useNativeDriver: Platform.OS !== "web" });
      animation.start();
    }, () => { if (active) progress.setValue(1); });
    return () => { active = false; animation?.stop(); subscription.remove(); };
  }, [progress]);
  return <Animated.View style={{ opacity: progress, transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }}>{children}</Animated.View>;
}
