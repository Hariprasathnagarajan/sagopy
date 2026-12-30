"use client";

import { useState, type FormEvent } from "react";
import {
  Check,
  Laptop,
  Pencil,
  Radio,
  RefreshCw,
  Smartphone,
  Speaker,
  Trash2,
  Volume2,
  X,
} from "lucide-react";
import {
  cn,
  translate,
  type UserDeviceDTO,
} from "@sagopy/shared";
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
  onRefresh,
  onTransfer,
  onRenameDevice,
  onRemoveDevice,
}: DevicesPopoverProps) {
  const player = usePlayer();
  const [transferringId, setTransferringId] = useState<string | null>(null);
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

  const activeDevice =
    devices.find((d) => d.id === activeDeviceId || d.isActive) ?? null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-3 backdrop-blur-sm sm:items-center"
      onClick={onClose}
    >
      <div className="w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        <GlassCard
          variant="elevated"
          className="space-y-4 rounded-[20px] border-white/10 bg-[#11131A]/90 p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/10 text-accent">
                <Radio className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-white">
                  {translate(uiLanguage, "connect_title")}
                </h2>
                <span className="mt-0.5 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
                  {translate(uiLanguage, "connect_synced_badge")}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {isAuthenticated && (
                <GlassButton
                  size="icon-sm"
                  variant="subtle"
                  onClick={onRefresh}
                  aria-label="Refresh devices"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </GlassButton>
              )}
              <GlassButton
                size="icon-sm"
                variant="subtle"
                onClick={onClose}
                aria-label="Close devices dialog"
              >
                <X className="h-4 w-4" />
              </GlassButton>
            </div>
          </div>

          {!isAuthenticated ? (
            <div className="space-y-3 py-6 text-center">
              <p className="text-sm text-glass-secondary">
                Sign in to sync playback and transfer listening seamlessly across web and mobile.
              </p>
              <GlassButton
                size="sm"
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
            <p className="py-6 text-center text-xs text-glass-muted">
              No devices registered yet. Open Sagopy on another tab or phone to connect.
            </p>
          ) : (
            <div className="space-y-2.5">
              {devices.map((device) => {
                const isMe = device.id === myDeviceId;
                const isActive = device.id === activeDeviceId || device.isActive;
                const isEditing = editingId === device.id;

                return (
                  <div
                    key={device.id}
                    className={cn(
                      "rounded-2xl border p-3 transition",
                      isActive
                        ? "border-accent/40 bg-accent/12"
                        : "border-white/10 bg-white/[0.04]",
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={cn(
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border",
                          isActive
                            ? "border-accent/40 bg-accent/20 text-accent"
                            : "border-white/12 bg-white/8 text-glass-secondary",
                        )}
                      >
                        {isActive && player.isPlaying ? (
                          <span className="flex h-3.5 items-end gap-[2px]">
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
                            onSubmit={(e) => void handleSaveRename(e, device.id)}
                            className="flex items-center gap-1.5"
                          >
                            <input
                              type="text"
                              autoFocus
                              maxLength={80}
                              value={editingName}
                              onChange={(e) => setEditingName(e.target.value)}
                              className="min-w-0 flex-1 rounded-lg border border-white/20 bg-white/10 px-2 py-1 text-xs text-white focus:outline-none"
                            />
                            <button
                              type="submit"
                              aria-label="Save device name"
                              className="rounded-lg bg-accent p-1 text-[#041311]"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                          </form>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <p className="truncate text-sm font-medium text-white">
                              {device.name}
                            </p>
                            {isMe && (
                              <span className="shrink-0 rounded-full bg-white/12 px-1.5 py-px text-[9px] font-semibold uppercase tracking-wide text-glass-secondary">
                                {translate(uiLanguage, "connect_this_device")}
                              </span>
                            )}
                          </div>
                        )}
                        <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-glass-muted">
                          <span
                            className={cn(
                              "h-1.5 w-1.5 rounded-full",
                              device.isOnline ? "bg-[#22C55E]" : "bg-white/25",
                            )}
                          />
                          {isActive
                            ? translate(uiLanguage, "connect_active")
                            : device.isOnline
                              ? translate(uiLanguage, "connect_online")
                              : translate(uiLanguage, "connect_offline")}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        {onRenameDevice && !isEditing && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(device.id);
                              setEditingName(device.name);
                            }}
                            aria-label={`Rename ${device.name}`}
                            className="rounded-full p-1.5 text-glass-muted hover:bg-white/10 hover:text-white"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {isActive ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-accent/20 px-2.5 py-1 text-[11px] font-medium text-accent">
                            <Check className="h-3 w-3" />
                            Active
                          </span>
                        ) : (
                          <GlassButton
                            size="xs"
                            variant="accent"
                            disabled={transferringId === device.id}
                            onClick={() => {
                              setTransferringId(device.id);
                              onTransfer(device.id);
                              setTimeout(() => setTransferringId(null), 800);
                            }}
                          >
                            Transfer
                          </GlassButton>
                        )}
                        {!isMe && (
                          <button
                            type="button"
                            onClick={() => onRemoveDevice(device.id)}
                            aria-label={`Remove ${device.name}`}
                            className="rounded-full p-1.5 text-glass-muted hover:bg-red-500/15 hover:text-red-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {isActive && activeDevice?.id === device.id && (
                      <div className="mt-3 flex items-center gap-2 border-t border-white/10 pt-2.5">
                        <Volume2 className="h-3.5 w-3.5 text-glass-secondary" />
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.02}
                          value={player.isMuted ? 0 : player.volume}
                          onChange={(e) => void player.setVolume(Number(e.target.value))}
                          aria-label="Active device volume"
                          className="sagopy-range flex-1"
                        />
                        <span className="w-8 text-right text-[10px] tabular-nums text-glass-muted">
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
