"use client";

import { useState, type FormEvent } from "react";
import {
  Check,
  Laptop,
  MoreHorizontal,
  Pencil,
  Smartphone,
  Speaker,
  Trash2,
  Volume2,
  X,
} from "lucide-react";
import { cn, translate, type UserDeviceDTO } from "@sagopy/shared";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/glass-button";
import { usePlayer } from "@/hooks/usePlayer";

export interface DevicesPopoverProps {
  open: boolean;
  onClose: () => void;
  uiLanguage?: string;
  devices: UserDeviceDTO[];
  myDeviceId?: string | null;
  activeDeviceId?: string | null;
  isAuthenticated: boolean;
  onOpenAuth: () => void;
  onRefresh: () => void;
  onTransfer: (deviceId: string) => void;
  onRenameDevice?: (deviceId: string, name: string) => Promise<void> | void;
  onRemoveDevice: (deviceId: string) => void;
}

function DeviceIcon({ platform }: { platform: UserDeviceDTO["platform"] }) {
  if (platform === "android" || platform === "ios") {
    return <Smartphone className="h-4 w-4" />;
  }
  if (platform === "desktop") {
    return <Speaker className="h-4 w-4" />;
  }
  return <Laptop className="h-4 w-4" />;
}

export function DevicesPopover({
  open,
  onClose,
  uiLanguage = "en",
  devices,
  myDeviceId,
  activeDeviceId,
  isAuthenticated,
  onOpenAuth,
  onTransfer,
  onRenameDevice,
  onRemoveDevice,
}: DevicesPopoverProps) {
  const player = usePlayer();
  const [transferringId, setTransferringId] = useState<string | null>(null);
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");

  if (!open) return null;

  const handleSaveRename = async (event: FormEvent, deviceId: string) => {
    event.preventDefault();
    const trimmed = editingName.trim();
    if (!trimmed || !onRenameDevice) return;
    await onRenameDevice(deviceId, trimmed);
    setEditingId(null);
    setEditingName("");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-3 backdrop-blur-sm sm:items-end sm:justify-end sm:pb-20 sm:pr-5"
      onClick={() => {
        setMenuOpenId(null);
        onClose();
      }}
    >
      <div
        className="w-full max-w-[300px]"
        onClick={(e) => e.stopPropagation()}
      >
        <GlassCard
          variant="elevated"
          className="space-y-3 rounded-[20px] border-white/15 bg-[#0f131b]/92 p-3.5 shadow-glass-lg"
        >
          <div className="flex items-center justify-between px-0.5">
            <h2 className="text-[14px] font-semibold text-white">
              {translate(uiLanguage, "connect_title")}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close devices"
              className="rounded-full p-1 text-glass-muted transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {!isAuthenticated ? (
            <div className="space-y-3 py-4 text-center">
              <p className="text-[12px] text-glass-secondary">
                Sign in to play and switch between your devices.
              </p>
              <GlassButton
                size="xs"
                variant="accent"
                onClick={() => {
                  onClose();
                  onOpenAuth();
                }}
              >
                {translate(uiLanguage, "profile_sign_in")}
              </GlassButton>
            </div>
          ) : devices.length === 0 ? (
            <p className="py-5 text-center text-[12px] text-glass-muted">
              Open Sagopy on another device to see it here.
            </p>
          ) : (
            <div className="space-y-1.5">
              {devices.map((device) => {
                const isMe = device.id === myDeviceId;
                const isActive = device.id === activeDeviceId || device.isActive;
                const isEditing = editingId === device.id;
                const hasMenu = Boolean(onRenameDevice) || !isMe;
                const menuOpen = menuOpenId === device.id;

                return (
                  <div
                    key={device.id}
                    onClick={() => {
                      if (!isActive && !isEditing) {
                        setTransferringId(device.id);
                        onTransfer(device.id);
                        setTimeout(() => setTransferringId(null), 800);
                      }
                    }}
                    className={cn(
                      "relative rounded-2xl border px-2.5 py-2 transition",
                      !isActive && !isEditing && "cursor-pointer hover:bg-white/[0.08]",
                      isActive
                        ? "border-accent/40 bg-accent/12"
                        : "border-white/8 bg-white/[0.03]",
                    )}
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className={cn(
                          "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border",
                          isActive
                            ? "border-accent/35 bg-accent/18 text-accent"
                            : "border-white/10 bg-white/[0.06] text-glass-secondary",
                        )}
                      >
                        {isActive && player.isPlaying ? (
                          <span className="flex h-3 items-end gap-[2px]">
                            <span className="sagopy-eq-bar" style={{ animationDelay: "0ms" }} />
                            <span className="sagopy-eq-bar" style={{ animationDelay: "160ms" }} />
                            <span className="sagopy-eq-bar" style={{ animationDelay: "320ms" }} />
                          </span>
                        ) : (
                          <DeviceIcon platform={device.platform} />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        {isEditing ? (
                          <form
                            onClick={(e) => e.stopPropagation()}
                            onSubmit={(e) => void handleSaveRename(e, device.id)}
                            className="flex items-center gap-1"
                          >
                            <input
                              type="text"
                              autoFocus
                              maxLength={80}
                              value={editingName}
                              onChange={(e) => setEditingName(e.target.value)}
                              className="h-7 min-w-0 flex-1 rounded-lg border border-white/20 bg-white/10 px-2 text-[12px] text-white focus:outline-none"
                            />
                            <button
                              type="submit"
                              aria-label={translate(uiLanguage, "library_save")}
                              className="rounded-lg bg-accent p-1 text-[#041311]"
                            >
                              <Check className="h-3 w-3" />
                            </button>
                          </form>
                        ) : (
                          <>
                            <p className="truncate text-[13px] font-medium text-white">
                              {isMe ? translate(uiLanguage, "connect_this_device") : device.name}
                            </p>
                            <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-glass-muted">
                              <span
                                className={cn(
                                  "h-1.5 w-1.5 rounded-full",
                                  device.isOnline ? "bg-[#34d399]" : "bg-white/25",
                                )}
                              />
                              <span>
                                {isActive
                                  ? translate(uiLanguage, "connect_active")
                                  : transferringId === device.id
                                    ? "..."
                                    : device.isOnline
                                      ? translate(uiLanguage, "connect_transfer")
                                      : translate(uiLanguage, "connect_offline")}
                              </span>
                            </p>
                          </>
                        )}
                      </div>

                      {hasMenu && !isEditing && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setMenuOpenId((prev) => (prev === device.id ? null : device.id));
                          }}
                          aria-label="More options"
                          className="rounded-full p-1 text-glass-muted transition hover:bg-white/10 hover:text-white"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </button>
                      )}
                    </div>

                    {menuOpen && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="absolute right-2 top-10 z-20 w-36 rounded-xl border border-white/15 bg-[#12161f]/95 p-1 shadow-glass-lg backdrop-blur-xl"
                      >
                        {onRenameDevice && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(device.id);
                              setEditingName(device.name);
                              setMenuOpenId(null);
                            }}
                            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[12px] text-glass-primary hover:bg-white/10"
                          >
                            <Pencil className="h-3 w-3" />
                            <span>{translate(uiLanguage, "devices_rename")}</span>
                          </button>
                        )}
                        {!isMe && (
                          <button
                            type="button"
                            onClick={() => {
                              setMenuOpenId(null);
                              onRemoveDevice(device.id);
                            }}
                            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[12px] text-red-300 hover:bg-red-500/15"
                          >
                            <Trash2 className="h-3 w-3" />
                            <span>{translate(uiLanguage, "devices_remove")}</span>
                          </button>
                        )}
                      </div>
                    )}

                    {isActive && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="mt-2.5 flex items-center gap-2 border-t border-white/10 pt-2"
                      >
                        <Volume2 className="h-3.5 w-3.5 text-glass-secondary" />
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.02}
                          value={player.isMuted ? 0 : player.volume}
                          onChange={(e) => void player.setVolume(Number(e.target.value))}
                          aria-label="Volume"
                          className="sagopy-range flex-1"
                        />
                        <span className="w-8 text-right text-[11px] tabular-nums text-glass-muted">
                          {Math.round((player.isMuted ? 0 : player.volume) * 100)}%
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </GlassCard>
      </div>
    </div>
  );
}
