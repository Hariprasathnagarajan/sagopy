export type UiLanguageCode = "en" | "ta" | "ml" | "hi";

export interface UiDictionary {
  nav_home: string;
  nav_search: string;
  nav_music: string;
  nav_library: string;
  nav_profile: string;
  player_play: string;
  player_pause: string;
  player_next: string;
  player_prev: string;
  player_shuffle: string;
  player_repeat: string;
  player_queue: string;
  player_devices: string;
  connect_title: string;
  connect_synced_badge: string;
  connect_active: string;
  connect_online: string;
  connect_offline: string;
  connect_transfer: string;
  connect_this_device: string;
  connect_playing_on: string;
  connect_idle: string;
  profile_title: string;
  profile_preferences: string;
  profile_display_name: string;
  profile_avatar_url: string;
  profile_bio: string;
  profile_country: string;
  profile_timezone: string;
  profile_ui_language: string;
  profile_audio_languages: string;
  profile_genres: string;
  profile_audio_quality: string;
  profile_crossfade: string;
  profile_autoplay: string;
  profile_explicit: string;
  profile_show_now_playing: string;
  profile_notifications: string;
  profile_save: string;
  profile_saved: string;
  profile_sign_in: string;
  profile_sign_out: string;
  home_continue_listening: string;
  home_resume: string;
}

export const UI_LANGUAGE_LABELS: Record<UiLanguageCode, string> = {
  en: "English",
  ta: "தமிழ் (Tamil)",
  ml: "മലയാളം (Malayalam)",
  hi: "हिन्दी (Hindi)",
};

const EN: UiDictionary = {
  nav_home: "Stream",
  nav_search: "Search",
  nav_music: "Music",
  nav_library: "Library",
  nav_profile: "Profile",
  player_play: "Play",
  player_pause: "Pause",
  player_next: "Next",
  player_prev: "Previous",
  player_shuffle: "Shuffle",
  player_repeat: "Repeat",
  player_queue: "Queue",
  player_devices: "Devices",
  connect_title: "Connect to a device",
  connect_synced_badge: "Synced · PostgreSQL",
  connect_active: "Active playback",
  connect_online: "Online",
  connect_offline: "Offline",
  connect_transfer: "Transfer Playback",
  connect_this_device: "This device",
  connect_playing_on: "Playing on",
  connect_idle: "Idle",
  profile_title: "Profile & Preferences",
  profile_preferences: "Playback & App Preferences",
  profile_display_name: "Display Name",
  profile_avatar_url: "Avatar URL",
  profile_bio: "Bio",
  profile_country: "Country",
  profile_timezone: "Timezone",
  profile_ui_language: "UI Language",
  profile_audio_languages: "Preferred Audio Languages",
  profile_genres: "Preferred Genres",
  profile_audio_quality: "Audio Quality",
  profile_crossfade: "Crossfade",
  profile_autoplay: "Autoplay",
  profile_explicit: "Allow Explicit",
  profile_show_now_playing: "Show Now Playing",
  profile_notifications: "Notifications",
  profile_save: "Save Preferences",
  profile_saved: "Preferences saved",
  profile_sign_in: "Sign in",
  profile_sign_out: "Sign out",
  home_continue_listening: "Continue Listening",
  home_resume: "Resume",
};

const TA: Partial<UiDictionary> = {
  nav_home: "முகப்பு",
  nav_search: "தேடு",
  nav_music: "இசை",
  nav_library: "நூலகம்",
  nav_profile: "சுயவிவரம்",
  player_devices: "சாதனங்கள்",
  connect_title: "சாதனத்தை இணைக்கவும்",
  connect_synced_badge: "ஒத்திசைவு · PostgreSQL",
  connect_transfer: "இங்கு மாற்று",
  profile_title: "சுயவிவரம் & விருப்பங்கள்",
  profile_ui_language: "செயலி மொழி",
  profile_audio_languages: "பாடல் மொழிகள்",
  profile_audio_quality: "ஒலி தரம்",
  profile_save: "சேமி",
  profile_saved: "சேமிக்கப்பட்டது",
  profile_sign_in: "உள்நுழை",
  profile_sign_out: "வெளியேறு",
  home_continue_listening: "தொடர்ந்து கேளுங்கள்",
  home_resume: "தொடர்",
};

const ML: Partial<UiDictionary> = {
  nav_home: "ഹോം",
  nav_search: "തിരയുക",
  nav_music: "സംഗീതം",
  nav_library: "ലൈബ്രറി",
  nav_profile: "പ്രൊഫൈൽ",
  player_devices: "ഉപകരണങ്ങൾ",
  connect_title: "ഒരു ഉപകരണത്തിലേക്ക് കണക്റ്റ് ചെയ്യുക",
  connect_synced_badge: "സിങ്ക് · PostgreSQL",
  connect_transfer: "ഇവിടെ കേൾക്കുക",
  profile_title: "പ്രൊഫൈലും മുൻഗണനകളും",
  profile_ui_language: "ആപ്പ് ഭാഷ",
  profile_audio_languages: "സംഗീത ഭാഷകൾ",
  profile_audio_quality: "ഓഡിയോ നിലവാരം",
  profile_save: "സേവ് ചെയ്യുക",
  profile_saved: "സേവ് ചെയ്തു",
  profile_sign_in: "സൈൻ ഇൻ",
  profile_sign_out: "സൈൻ ഔട്ട്",
  home_continue_listening: "കേൾക്കുന്നത് തുടരുക",
  home_resume: "തുടരുക",
};

const HI: Partial<UiDictionary> = {
  nav_home: "होम",
  nav_search: "खोजें",
  nav_music: "संगीत",
  nav_library: "लाइब्रेरी",
  nav_profile: "प्रोफ़ाइल",
  player_devices: "डिवाइस",
  connect_title: "किसी डिवाइस से कनेक्ट करें",
  connect_synced_badge: "सिंक · PostgreSQL",
  connect_transfer: "यहाँ चलाएँ",
  profile_title: "प्रोफ़ाइल और पसंद",
  profile_ui_language: "ऐप भाषा",
  profile_audio_languages: "पसंदीदा संगीत भाषाएँ",
  profile_audio_quality: "ऑडियो क्वालिटी",
  profile_save: "सेव करें",
  profile_saved: "सेव हो गया",
  profile_sign_in: "साइन इन",
  profile_sign_out: "साइन आउट",
  home_continue_listening: "सुनना जारी रखें",
  home_resume: "फिर से चलाएँ",
};

const DICTIONARIES: Record<UiLanguageCode, Partial<UiDictionary>> = {
  en: EN,
  ta: TA,
  ml: ML,
  hi: HI,
};

export function normalizeUiLanguage(code?: string | null): UiLanguageCode {
  if (code === "ta" || code === "ml" || code === "hi") return code;
  return "en";
}

export function translate(
  lang: string | null | undefined,
  key: keyof UiDictionary,
): string {
  const code = normalizeUiLanguage(lang);
  return DICTIONARIES[code][key] ?? EN[key];
}
