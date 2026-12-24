import type { ReactNode } from "react";
import { Platform, StyleSheet, View, type ViewProps } from "react-native";
import { BlurView } from "expo-blur";
import {
  cn,
  glassBlur,
  glassColors,
  type GlassVariant,
} from "@sagopy/shared";

export interface GlassCardProps extends ViewProps {
  variant?: GlassVariant;
  padded?: boolean;
  className?: string;
  children?: ReactNode;
}

const VARIANT_INTENSITY: Record<GlassVariant, number> = {
  subtle: glassBlur.sm,
  default: glassBlur.xl,
  elevated: glassBlur["2xl"],
  interactive: glassBlur.xl,
};

const VARIANT_OVERLAY: Record<GlassVariant, string> = {
  subtle: glassColors.surface.subtle,
  default: glassColors.surface.default,
  elevated: glassColors.surface.elevated,
  interactive: glassColors.surface.default,
};

const VARIANT_BORDER: Record<GlassVariant, string> = {
  subtle: glassColors.border.subtle,
  default: glassColors.border.default,
  elevated: glassColors.border.strong,
  interactive: glassColors.border.default,
};

/**
 * Reusable frosted-glass surface wrapper for iOS & Android.
 * Uses native `BlurView` on iOS and falls back to translucent tinted glass on older Android
 * where real-time blur can cause jank.
 */
export function GlassCard({
  variant = "default",
  padded = true,
  className,
  style,
  children,
  ...rest
}: GlassCardProps) {
  const overlayColor = VARIANT_OVERLAY[variant];
  const borderColor = VARIANT_BORDER[variant];

  return (
    <View
      className={cn(
        "overflow-hidden rounded-glass-lg",
        padded && "p-4",
        className,
      )}
      style={[
        {
          borderWidth: 1,
          borderColor,
          backgroundColor:
            Platform.OS === "ios" ? "transparent" : overlayColor,
        },
        style,
      ]}
      {...rest}
    >
      {Platform.OS === "ios" ? (
        <BlurView
          intensity={VARIANT_INTENSITY[variant]}
          tint="dark"
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      {Platform.OS === "ios" ? (
        <View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { backgroundColor: overlayColor }]}
        />
      ) : null}
      <View
        pointerEvents="none"
        style={styles.topHighlight}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  topHighlight: {
    position: "absolute",
    top: 0,
    left: 16,
    right: 16,
    height: 1,
    backgroundColor: "rgba(255, 255, 255, 0.22)",
  },
});
