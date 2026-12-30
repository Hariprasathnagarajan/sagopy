import { Tabs } from "expo-router";
import { BlurView } from "expo-blur";
import { Platform, StyleSheet, Text } from "react-native";
import { translate } from "@sagopy/shared";
import { useMobileLibrary } from "@/lib/library-context";

function TabGlyph({ label, focused }: { label: string; focused: boolean }) {
  return (
    <Text
      style={{
        fontSize: 16,
        color: focused ? "#f8fafc" : "rgba(248, 250, 252, 0.50)",
      }}
    >
      {label}
    </Text>
  );
}

export default function TabsLayout() {
  const { connect } = useMobileLibrary();
  const uiLang = connect.profile?.uiLanguage ?? "en";

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: "transparent" },
        tabBarActiveTintColor: "#f8fafc",
        tabBarInactiveTintColor: "rgba(248, 250, 252, 0.52)",
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "600",
          marginBottom: 4,
        },
        tabBarStyle: {
          position: "absolute",
          left: 16,
          right: 16,
          bottom: 14,
          height: 60,
          borderRadius: 24,
          borderTopWidth: 1,
          borderWidth: 1,
          borderColor: "rgba(255, 255, 255, 0.14)",
          backgroundColor:
            Platform.OS === "ios"
              ? "transparent"
              : "rgba(18, 22, 30, 0.88)",
          overflow: "hidden",
          elevation: 0,
        },
        tabBarBackground: () =>
          Platform.OS === "ios" ? (
            <BlurView
              intensity={35}
              tint="dark"
              style={[
                StyleSheet.absoluteFill,
                { backgroundColor: "rgba(255, 255, 255, 0.08)" },
              ]}
            />
          ) : null,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: translate(uiLang, "nav_home"),
          tabBarIcon: ({ focused }) => <TabGlyph label="◉" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="library"
        options={{
          title: translate(uiLang, "nav_library"),
          tabBarIcon: ({ focused }) => <TabGlyph label="≡" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: translate(uiLang, "nav_profile"),
          tabBarIcon: ({ focused }) => <TabGlyph label="◎" focused={focused} />,
        }}
      />
    </Tabs>
  );
}
