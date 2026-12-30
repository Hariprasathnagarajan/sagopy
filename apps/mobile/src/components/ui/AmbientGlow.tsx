import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { usePlayerStore } from "@sagopy/shared";

export interface AmbientGlowProps {
  children: ReactNode;
}

/**
 * Subtle native ambient backdrop whose diffused glow orbs softly tint
 * to the currently playing track's accent color.
 */
export function AmbientGlow({ children }: AmbientGlowProps) {
  const ambientColor = usePlayerStore((state) => state.ambientColor);

  return (
    <View style={styles.root}>
      <View
        pointerEvents="none"
        style={[
          styles.topWash,
          { backgroundColor: ambientColor },
        ]}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#121212",
  },
  topWash: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 180,
    opacity: 0.14,
  },
});
