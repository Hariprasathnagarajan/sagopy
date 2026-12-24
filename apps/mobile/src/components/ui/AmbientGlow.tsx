import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { usePlayerStore } from "@sagopy/shared";

export interface AmbientGlowProps {
  children: ReactNode;
}

/**
 * Subtle native ambient backdrop whose diffused glow orbs softly tint
 * to the currently playing track or video's accent color.
 */
export function AmbientGlow({ children }: AmbientGlowProps) {
  const ambientColor = usePlayerStore((state) => state.ambientColor);

  return (
    <View style={styles.root}>
      <View
        pointerEvents="none"
        style={[
          styles.topOrb,
          { backgroundColor: ambientColor },
        ]}
      />
      <View
        pointerEvents="none"
        style={[
          styles.bottomOrb,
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
    backgroundColor: "#090b0f",
  },
  topOrb: {
    position: "absolute",
    top: -120,
    left: -80,
    width: 340,
    height: 340,
    borderRadius: 170,
    opacity: 0.16,
  },
  bottomOrb: {
    position: "absolute",
    bottom: -140,
    right: -90,
    width: 300,
    height: 300,
    borderRadius: 150,
    opacity: 0.12,
  },
});
