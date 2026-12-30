import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { translate, type UserDeviceDTO } from "@sagopy/shared";
import { GlassCard } from "@/components/ui/GlassCard";

export interface DevicesModalProps {
  visible: boolean;
  onClose: () => void;
  uiLanguage?: string;
  devices: UserDeviceDTO[];
  myDeviceId?: string | null;
  activeDeviceId?: string | null;
  isAuthenticated: boolean;
  onOpenAuth: () => void;
  onTransfer: (deviceId: string) => void;
}

export function DevicesModal({
  visible,
  onClose,
  uiLanguage = "en",
  devices,
  myDeviceId,
  activeDeviceId,
  isAuthenticated,
  onOpenAuth,
  onTransfer,
}: DevicesModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable
        onPress={onClose}
        className="flex-1 justify-end bg-black/70 p-3"
      >
        <Pressable onPress={() => {}}>
          <GlassCard
            variant="elevated"
            className="max-h-[70vh] rounded-[20px] border-white/10 bg-[#11131A] p-5"
          >
            <View className="mb-4 flex-row items-center justify-between">
              <View className="gap-1">
                <Text className="text-base font-bold text-white">
                  {translate(uiLanguage, "connect_title")}
                </Text>
                <View className="flex-row items-center gap-1.5 self-start rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2 py-0.5">
                  <View
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: 3,
                      backgroundColor: "#22C55E",
                    }}
                  />
                  <Text className="text-[10px] font-medium text-emerald-300">
                    {translate(uiLanguage, "connect_synced_badge")}
                  </Text>
                </View>
              </View>
              <Pressable
                onPress={onClose}
                className="rounded-full bg-white/10 px-3 py-1.5"
              >
                <Text className="text-xs font-semibold text-white">Close</Text>
              </Pressable>
            </View>

            {!isAuthenticated ? (
              <View className="items-center gap-3 py-6">
                <Text className="text-center text-sm text-glass-secondary">
                  Sign in to transfer playback between phone and web.
                </Text>
                <Pressable
                  onPress={() => {
                    onClose();
                    onOpenAuth();
                  }}
                  className="rounded-full bg-accent px-6 py-2.5"
                >
                  <Text className="text-xs font-semibold text-canvas">
                    {translate(uiLanguage, "profile_sign_in")}
                  </Text>
                </Pressable>
              </View>
            ) : devices.length === 0 ? (
              <Text className="py-6 text-center text-xs text-glass-muted">
                No connected devices yet.
              </Text>
            ) : (
              <ScrollView>
                {devices.map((device) => {
                  const isMe = device.id === myDeviceId;
                  const isActive = device.id === activeDeviceId || device.isActive;
                  return (
                    <View
                      key={device.id}
                      className={`mb-2 flex-row items-center justify-between rounded-2xl border p-3 ${
                        isActive
                          ? "border-accent/50 bg-accent/15"
                          : "border-white/10 bg-white/5"
                      }`}
                    >
                      <View className="flex-1 pr-3">
                        <Text className="text-sm font-semibold text-white">
                          {device.name}
                          {isMe ? ` (${translate(uiLanguage, "connect_this_device")})` : ""}
                        </Text>
                        <View className="mt-0.5 flex-row items-center gap-1.5">
                          <View
                            style={{
                              width: 6,
                              height: 6,
                              borderRadius: 3,
                              backgroundColor: device.isOnline
                                ? "#22C55E"
                                : "rgba(255,255,255,0.25)",
                            }}
                          />
                          <Text className="text-xs text-glass-muted">
                            {isActive
                              ? translate(uiLanguage, "connect_active")
                              : device.isOnline
                                ? translate(uiLanguage, "connect_online")
                                : translate(uiLanguage, "connect_offline")}
                          </Text>
                        </View>
                      </View>
                      {isActive ? (
                        <View className="rounded-full bg-accent/25 px-3 py-1">
                          <Text className="text-xs font-semibold text-accent">
                            Active
                          </Text>
                        </View>
                      ) : (
                        <Pressable
                          onPress={() => onTransfer(device.id)}
                          className="rounded-full bg-accent px-3.5 py-1.5"
                        >
                          <Text className="text-xs font-semibold text-canvas">
                            Transfer
                          </Text>
                        </Pressable>
                      )}
                    </View>
                  );
                })}
              </ScrollView>
            )}
          </GlassCard>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
