import { useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { GlassCard } from "@/components/ui/GlassCard";
import type { useAuth } from "@/hooks/useAuth";

export interface AuthModalProps {
  visible: boolean;
  onClose: () => void;
  auth: ReturnType<typeof useAuth>;
}

export function AuthModal({ visible, onClose, auth }: AuthModalProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");

  const handleSubmit = async () => {
    try {
      if (mode === "login") {
        await auth.login({ email: email.trim(), password });
      } else {
        await auth.register({
          email: email.trim(),
          password,
          displayName: displayName.trim(),
        });
      }
      setPassword("");
      onClose();
    } catch {
      // Error displayed inline inside modal.
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {
        auth.clearError();
        onClose();
      }}
    >
      <View className="flex-1 items-center justify-center bg-black/75 px-5">
        <GlassCard variant="elevated" className="w-full max-w-[380px] gap-4 rounded-3xl p-5">
          <View className="flex-row items-start justify-between">
            <View className="flex-1">
              <Text className="text-base font-bold text-glass-primary">
                {mode === "login" ? "Sign in to Sagopy" : "Create account"}
              </Text>
              <Text className="mt-0.5 text-xs text-glass-secondary">
                Keep your music everywhere you listen.
              </Text>
            </View>
            <Pressable
              onPress={() => {
                auth.clearError();
                onClose();
              }}
              className="rounded-full px-2 py-1"
            >
              <Text className="text-base text-glass-muted">✕</Text>
            </Pressable>
          </View>

          <View className="flex-row rounded-full border border-white/10 bg-white/5 p-1">
            <Pressable
              onPress={() => {
                auth.clearError();
                setMode("login");
              }}
              className={`flex-1 items-center rounded-full py-1.5 ${
                mode === "login" ? "bg-white/15" : ""
              }`}
            >
              <Text className="text-xs font-medium text-glass-primary">
                Sign in
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                auth.clearError();
                setMode("register");
              }}
              className={`flex-1 items-center rounded-full py-1.5 ${
                mode === "register" ? "bg-white/15" : ""
              }`}
            >
              <Text className="text-xs font-medium text-glass-primary">
                Create account
              </Text>
            </Pressable>
          </View>

          <View className="gap-3">
            {mode === "register" ? (
              <TextInput
                value={displayName}
                onChangeText={setDisplayName}
                placeholder="Display name"
                placeholderTextColor="rgba(248,250,252,0.45)"
                className="h-[40px] rounded-xl border border-white/12 bg-white/5 px-3.5 text-sm text-glass-primary"
              />
            ) : null}

            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="Email"
              autoCapitalize="none"
              keyboardType="email-address"
              placeholderTextColor="rgba(248,250,252,0.45)"
              className="h-[40px] rounded-xl border border-white/12 bg-white/5 px-3.5 text-sm text-glass-primary"
            />

            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder={mode === "register" ? "At least 8 characters" : "Password"}
              secureTextEntry
              placeholderTextColor="rgba(248,250,252,0.45)"
              className="h-[40px] rounded-xl border border-white/12 bg-white/5 px-3.5 text-sm text-glass-primary"
            />
          </View>

          {auth.error ? (
            <Text className="rounded-xl border border-red-400/25 bg-red-500/15 px-3 py-2 text-xs text-red-200">
              {auth.error}
            </Text>
          ) : null}

          <Pressable
            onPress={() => void handleSubmit()}
            disabled={auth.isSubmitting}
            className="flex-row items-center justify-center gap-2 rounded-full bg-accent py-2.5"
          >
            {auth.isSubmitting ? <ActivityIndicator color="#090b0f" /> : null}
            <Text className="text-sm font-semibold text-canvas">
              {mode === "login" ? "Sign in" : "Create account"}
            </Text>
          </Pressable>
        </GlassCard>
      </View>
    </Modal>
  );
}
