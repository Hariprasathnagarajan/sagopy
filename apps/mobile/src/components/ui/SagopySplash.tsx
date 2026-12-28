import { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { BlurView } from "expo-blur";

export interface SagopySplashProps {
  onComplete: () => void;
}

/**
 * Lightweight native splash parity for iOS & Android with zero extra dependencies.
 * Mirrors the Web liquid-glass droplet → squircle reveal timing using native Animated drivers.
 */
export function SagopySplash({ onComplete }: SagopySplashProps) {
  const [hidden, setHidden] = useState(false);
  const scale = useRef(new Animated.Value(0.28)).current;
  const tileRadius = useRef(new Animated.Value(72)).current;
  const containerOpacity = useRef(new Animated.Value(1)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const glowOpacity = useRef(new Animated.Value(0)).current;
  const completedRef = useRef(false);

  const finish = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    Animated.timing(containerOpacity, {
      toValue: 0,
      duration: 380,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(() => {
      setHidden(true);
      onComplete();
    });
  };

  useEffect(() => {
    let cancelled = false;
    let reduceTimer: ReturnType<typeof setTimeout> | undefined;

    void AccessibilityInfo.isReduceMotionEnabled()
      .then((reduceMotion) => {
        if (cancelled) return;
        if (reduceMotion) {
          scale.setValue(1);
          logoOpacity.setValue(1);
          reduceTimer = setTimeout(finish, 400);
          return;
        }

        Animated.timing(tileRadius, {
          toValue: 34,
          duration: 480,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: false,
        }).start();

        Animated.sequence([
          Animated.parallel([
            Animated.spring(scale, {
              toValue: 1,
              damping: 18,
              stiffness: 170,
              mass: 0.9,
              useNativeDriver: true,
            }),
            Animated.timing(logoOpacity, {
              toValue: 1,
              duration: 420,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
            Animated.timing(glowOpacity, {
              toValue: 0.32,
              duration: 520,
              easing: Easing.out(Easing.quad),
              useNativeDriver: true,
            }),
          ]),
          Animated.delay(520),
        ]).start(() => {
          if (!cancelled) finish();
        });
      })
      .catch(() => {
        if (!cancelled) finish();
      });

    const safetyTimer = setTimeout(() => {
      if (!cancelled) finish();
    }, 2800);

    return () => {
      cancelled = true;
      if (reduceTimer) clearTimeout(reduceTimer);
      clearTimeout(safetyTimer);
    };
  }, []);

  if (hidden) return null;

  return (
    <Animated.View
      style={[styles.overlay, { opacity: containerOpacity }]}
      pointerEvents="auto"
    >
      <Pressable onPress={finish} style={styles.pressArea}>
        <Animated.View
          style={[
            styles.glowRing,
            { opacity: glowOpacity, transform: [{ scale }] },
          ]}
        />

        <Animated.View
          style={[
            styles.tileWrap,
            {
              transform: [{ scale }],
            },
          ]}
        >
          <Animated.View
            style={[
              styles.tile,
              { borderRadius: tileRadius },
            ]}
          >
            {Platform.OS === "ios" ? (
              <BlurView
                intensity={32}
                tint="dark"
                style={StyleSheet.absoluteFill}
              />
            ) : null}
            <View style={styles.topFrost} />
            <Animated.View style={{ opacity: logoOpacity, alignItems: "center" }}>
              {/* Minimalist geometric parity with SAGOPY_LOGO_SVG without adding react-native-svg */}
              <View style={styles.markBox}>
                <View style={styles.dotTopRight} />
                <Text style={styles.markLetter}>S</Text>
                <View style={styles.dotBottomLeft} />
              </View>
            </Animated.View>
          </Animated.View>
        </Animated.View>

        <Animated.Text style={[styles.wordmark, { opacity: logoOpacity }]}>
          SAGOPY
        </Animated.Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 100,
    backgroundColor: "#090b0f",
  },
  pressArea: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  glowRing: {
    position: "absolute",
    width: 196,
    height: 196,
    borderRadius: 98,
    backgroundColor: "#14b8a6",
  },
  tileWrap: {
    width: 136,
    height: 136,
    alignItems: "center",
    justifyContent: "center",
  },
  tile: {
    width: 136,
    height: 136,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.22)",
    backgroundColor:
      Platform.OS === "ios"
        ? "rgba(255, 255, 255, 0.08)"
        : "rgba(15, 19, 26, 0.92)",
    alignItems: "center",
    justifyContent: "center",
  },
  topFrost: {
    position: "absolute",
    top: 0,
    left: 20,
    right: 20,
    height: 1,
    backgroundColor: "rgba(255, 255, 255, 0.32)",
  },
  markBox: {
    width: 72,
    height: 72,
    alignItems: "center",
    justifyContent: "center",
  },
  markLetter: {
    fontSize: 54,
    fontWeight: "700",
    color: "#f8fafc",
    includeFontPadding: false,
  },
  dotTopRight: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: "#f8fafc",
  },
  dotBottomLeft: {
    position: "absolute",
    bottom: 6,
    left: 6,
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: "#f8fafc",
  },
  wordmark: {
    position: "absolute",
    bottom: 58,
    color: "rgba(248, 250, 252, 0.85)",
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: 3.2,
  },
});
