import { useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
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
  isPlaying?: boolean;
  volume?: number;
  onSetVolume?: (v: number) => void;
  onOpenAuth: () => void;
  onTransfer: (deviceId: string) => void;
  onRenameDevice?: (deviceId: string, name: string) => Promise<void> | void;
  onRemoveDevice?: (deviceId: string) => Promise<void> | void;
}

export function DevicesModal({
  visible,
  onClose,
  uiLanguage = "en",
  devices,
  myDeviceId,
  activeDeviceId,
  isAuthenticated,
  isPlaying = false,
  volume = 0.85,
  onSetVolume,
  onOpenAuth,
  onTransfer,
  onRenameDevice,
  onRemoveDevice,
}: DevicesModalProps) {
  const [menuId, setMenuId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");

  const handleSaveRename = async (deviceId: string) => {
    const trimmed = editingName.trim();
    if (!trimmed || !onRenameDevice) return;
    await onRenameDevice(deviceId, trimmed);
    setEditingId(null);
    setEditingName("");
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={() => {
        setMenuId(null);
        setEditingId(null);
        onClose();
      }}
    >
      <Pressable
        onPress={() => {
          setMenuId(null);
          setEditingId(null);
          onClose();
        }}
        className="flex-1 justify-end bg-black/65 p-3"
      >
        <Pressable onPress={() => {}}>
          <GlassCard
            variant="elevated"
            className="max-h-[70vh] rounded-[22px] border-white/15 bg-[#0f131b] p-4"
          >
            <View className="mb-3 flex-row items-center justify-between px-0.5">
              <Text className="text-base font-semibold text-white">
                {translate(uiLanguage, "connect_title")}
              </Text>
              <Pressable
                onPress={onClose}
                className="rounded-full bg-white/10 px-2.5 py-1"
              >
                <Text className="text-xs font-medium text-white">✕</Text>
              </Pressable>
            </View>

            {!isAuthenticated ? (
              <View className="items-center gap-3 py-5">
                <Text className="text-center text-xs text-glass-secondary">
                  Sign in to play and switch between your devices.
                </Text>
                <Pressable
                  onPress={() => {
                    onClose();
                    onOpenAuth();
                  }}
                  className="rounded-full bg-accent px-5 py-2"
                >
                  <Text className="text-xs font-semibold text-canvas">
                    {translate(uiLanguage, "profile_sign_in")}
                  </Text>
                </Pressable>
              </View>
            ) : devices.length === 0 ? (
              <Text className="py-5 text-center text-xs text-glass-muted">
                Open Sagopy on another device to see it here.
              </Text>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false}>
                {devices.map((device) => {
                  const isMe = device.id === myDeviceId;
                  const isActive = device.id === activeDeviceId || device.isActive;
                  const isEditing = editingId === device.id;
                  const showMenu = menuId === device.id;
                  const hasMenu = Boolean(onRenameDevice) || (!isMe && Boolean(onRemoveDevice));

                  return (
                    <Pressable
                      key={device.id}
                      onPress={() => {
                        if (!isActive && !isEditing) onTransfer(device.id);
                      }}
                      className={`mb-2 rounded-2xl border p-3 ${
                        isActive
                          ? "border-accent/45 bg-accent/14"
                          : "border-white/10 bg-white/[0.04]"
                      }`}
                    >
                      <View className="flex-row items-center gap-3">
                        <View
                          className={`h-9 w-9 items-center justify-center rounded-xl border ${
                            isActive
                              ? "border-accent/35 bg-accent/20"
                              : "border-white/10 bg-white/8"
                          }`}
                        >
                          <Text className="text-sm text-white">
                            {isActive && isPlaying
                              ? "ılı"
                              : device.platform === "android" || device.platform === "ios"
                                ? "▯"
                                : "▭"}
                          </Text>
                        </View>

                        <View className="flex-1">
                          {isEditing ? (
                            <View className="flex-row items-center gap-2">
                              <TextInput
                                value={editingName}
                                onChangeText={setEditingName}
                                autoFocus
                                maxLength={80}
                                className="flex-1 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1 text-xs text-white"
                              />
                              <Pressable
                                onPress={() => void handleSaveRename(device.id)}
                                className="rounded-lg bg-accent px-2.5 py-1"
                              >
                                <Text className="text-xs font-semibold text-canvas">
                                  {translate(uiLanguage, "library_save")}
                                </Text>
                              </Pressable>
                            </View>
                          ) : (
                            <>
                              <Text
                                numberOfLines={1}
                                className="text-[13px] font-semibold text-white"
                              >
                                {isMe
                                  ? translate(uiLanguage, "connect_this_device")
                                  : device.name}
                              </Text>
                              <View className="mt-0.5 flex-row items-center gap-1.5">
                                <View
                                  style={{
                                    width: 6,
                                    height: 6,
                                    borderRadius: 3,
                                    backgroundColor: device.isOnline
                                      ? "#34d399"
                                      : "rgba(255,255,255,0.25)",
                                  }}
                                />
                                <Text className="text-[11px] text-glass-muted">
                                  {isActive
                                    ? translate(uiLanguage, "connect_active")
                                    : device.isOnline
                                      ? translate(uiLanguage, "connect_transfer")
                                      : translate(uiLanguage, "connect_offline")}
                                </Text>
                              </View>
                            </>
                          )}
                        </View>

                        {hasMenu && !isEditing ? (
                          <Pressable
                            hitSlop={10}
                            onPress={() =>
                              setMenuId((prev) =>
                                prev === device.id ? null : device.id,
                              )
                            }
                            className="rounded-full px-2 py-1"
                          >
                            <Text className="text-base text-glass-secondary">⋯</Text>
                          </Pressable>
                        ) : null}
                      </View>

                      {showMenu ? (
                        <View className="mt-2 flex-row gap-2 border-t border-white/10 pt-2">
                          {onRenameDevice ? (
                            <Pressable
                              onPress={() => {
                                setEditingId(device.id);
                                setEditingName(device.name);
                                setMenuId(null);
                              }}
                              className="rounded-full bg-white/10 px-3 py-1"
                            >
                              <Text className="text-xs text-white">
                                {translate(uiLanguage, "devices_rename")}
                              </Text>
                            </Pressable>
                          ) : null}
                          {!isMe && onRemoveDevice ? (
                            <Pressable
                              onPress={() => {
                                setMenuId(null);
                                void onRemoveDevice(device.id);
                              }}
                              className="rounded-full bg-red-500/20 px-3 py-1"
                            >
                              <Text className="text-xs text-red-200">
                                {translate(uiLanguage, "devices_remove")}
                              </Text>
                            </Pressable>
                          ) : null}
                        </View>
                      ) : null}

                      {isActive && onSetVolume ? (
                        <View className="mt-2.5 flex-row items-center justify-between gap-2 border-t border-white/10 pt-2">
                          <Text className="text-[11px] text-glass-secondary">
                            Volume
                          </Text>
                          <View className="flex-row items-center gap-2">
                            <Pressable
                              onPress={() =>
                                onSetVolume(Math.max(0, Number((volume - 0.1).toFixed(2))))
                              }
                              className="rounded-full bg-white/10 px-2.5 py-0.5"
                            >
                              <Text className="text-xs text-white">−</Text>
                            </Pressable>
                            <Text
                              className="w-9 text-center text-[11px] text-white"
                              style={{ fontVariant: ["tabular-nums"] }}
                            >
                              {Math.round(volume * 100)}%
                            </Text>
                            <Pressable
                              onPress={() =>
                                onSetVolume(Math.min(1, Number((volume + 0.1).toFixed(2))))
                              }
                              className="rounded-full bg-white/10 px-2.5 py-0.5"
                            >
                              <Text className="text-xs text-white">+</Text>
                            </Pressable>
                          </View>
                        </View>
                      ) : null}
                    </Pressable>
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
