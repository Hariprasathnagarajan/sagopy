import { createContext, useContext } from "react";
import type { MediaItem } from "@sagopy/shared";
import type { useLikes } from "@/hooks/useLikes";
import type { usePlaylist } from "@/hooks/usePlaylist";
import type { useHistory } from "@/hooks/useHistory";
import type { useLocalMedia } from "@/hooks/useLocalMedia";
import type { useAuth } from "@/hooks/useAuth";
import type { useConnect } from "@/hooks/useConnect";

export interface MobileLibraryContextValue {
  auth: ReturnType<typeof useAuth>;
  connect: ReturnType<typeof useConnect>;
  likes: ReturnType<typeof useLikes>;
  playlists: ReturnType<typeof usePlaylist>;
  history: ReturnType<typeof useHistory>;
  localMedia: ReturnType<typeof useLocalMedia>;
  openAuthModal: () => void;
  promptAddToPlaylist: (item: MediaItem) => void;
}

export const MobileLibraryContext = createContext<MobileLibraryContextValue | null>(
  null,
);

export function useMobileLibrary(): MobileLibraryContextValue {
  const ctx = useContext(MobileLibraryContext);
  if (!ctx) {
    throw new Error("useMobileLibrary must be used inside RootLayout provider");
  }
  return ctx;
}
