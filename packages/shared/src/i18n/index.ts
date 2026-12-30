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
  player_resume: string;
  player_up_next: string;
  player_queue: string;
  player_devices: string;
  connect_title: string;
  connect_synced_badge: string;
  connect_active: string;
  connect_online: string;
  connect_offline: string;
  connect_transfer: string;
  connect_this_device: string;
  connect_listening_on_this: string;
  connect_playing_on: string;
  connect_idle: string;
  devices_rename: string;
  devices_remove: string;
  devices_tap_to_play: string;
  library_playlists: string;
  library_liked_songs: string;
  library_history: string;
  library_new_playlist: string;
  library_add_to_playlist: string;
  library_save: string;
  library_cancel: string;
  library_delete: string;
  library_recently_played: string;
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
  profile_appearance: string;
  profile_your_devices: string;
  profile_save: string;
  profile_saved: string;
  profile_sign_in: string;
  profile_sign_out: string;
  home_continue_listening: string;
  home_resume: string;
  quality_low: string;
  quality_standard: string;
  quality_high: string;
  quality_lossless: string;
  empty_nothing_playing: string;
  empty_playback_error: string;
  empty_no_search_results: string;
  empty_no_playlists: string;
}

export const UI_LANGUAGE_LABELS: Record<UiLanguageCode, string> = {
  en: "English",
  ta: "தமிழ்",
  ml: "മലയാളം",
  hi: "हिन्दी",
};

const EN: UiDictionary = {
  nav_home: "Home",
  nav_search: "Search",
  nav_music: "Local",
  nav_library: "Library",
  nav_profile: "Profile",
  player_play: "Play",
  player_pause: "Pause",
  player_next: "Next",
  player_prev: "Previous",
  player_shuffle: "Shuffle",
  player_repeat: "Repeat",
  player_resume: "Resume",
  player_up_next: "Up next",
  player_queue: "Up next",
  player_devices: "Devices",
  connect_title: "Devices",
  connect_synced_badge: "",
  connect_active: "Active",
  connect_online: "Available",
  connect_offline: "Offline",
  connect_transfer: "Switch here",
  connect_this_device: "This device",
  connect_listening_on_this: "Listening on this device",
  connect_playing_on: "Playing on",
  connect_idle: "Nothing playing",
  devices_rename: "Rename",
  devices_remove: "Remove",
  devices_tap_to_play: "Tap to play on this device",
  library_playlists: "Playlists",
  library_liked_songs: "Liked Songs",
  library_history: "History",
  library_new_playlist: "New playlist",
  library_add_to_playlist: "Add to playlist",
  library_save: "Save",
  library_cancel: "Cancel",
  library_delete: "Delete",
  library_recently_played: "Recently played",
  profile_title: "Profile",
  profile_preferences: "Preferences",
  profile_display_name: "Display name",
  profile_avatar_url: "Photo URL",
  profile_bio: "Bio",
  profile_country: "Country",
  profile_timezone: "Timezone",
  profile_ui_language: "Language",
  profile_audio_languages: "Music languages",
  profile_genres: "Favourite genres",
  profile_audio_quality: "Sound quality",
  profile_crossfade: "Crossfade",
  profile_autoplay: "Autoplay",
  profile_explicit: "Explicit songs",
  profile_show_now_playing: "Show what I'm playing",
  profile_notifications: "Notifications",
  profile_appearance: "Appearance",
  profile_your_devices: "Your devices",
  profile_save: "Save",
  profile_saved: "Saved",
  profile_sign_in: "Sign in",
  profile_sign_out: "Log out",
  home_continue_listening: "Continue listening",
  home_resume: "Resume",
  quality_low: "Low",
  quality_standard: "Standard",
  quality_high: "High",
  quality_lossless: "Lossless",
  empty_nothing_playing: "Nothing playing right now",
  empty_playback_error: "We couldn't play this song right now—try again",
  empty_no_search_results: "No songs found for that search",
  empty_no_playlists: "No playlists yet",
};

const TA: Partial<UiDictionary> = {
  nav_home: "முகப்பு",
  nav_search: "தேடு",
  nav_music: "உள்ளூர்",
  nav_library: "நூலகம்",
  nav_profile: "சுயவிவரம்",
  player_play: "இயக்கு",
  player_pause: "நிறுத்து",
  player_next: "அடுத்து",
  player_prev: "முந்தைய",
  player_resume: "தொடர்",
  player_up_next: "அடுத்து வரவுள்ளவை",
  player_queue: "அடுத்து வரவுள்ளவை",
  player_devices: "சாதனங்கள்",
  connect_title: "சாதனங்கள்",
  connect_synced_badge: "",
  connect_active: "இயங்குகிறது",
  connect_online: "தயார்",
  connect_offline: "ஆஃப்லைன்",
  connect_transfer: "இங்கு மாற்று",
  connect_this_device: "இந்த சாதனம்",
  connect_listening_on_this: "இந்த சாதனத்தில் கேட்கிறீர்கள்",
  connect_playing_on: "இயங்கும் இடம்",
  devices_rename: "பெயர் மாற்று",
  devices_remove: "நீக்கு",
  devices_tap_to_play: "இந்த சாதனத்தில் இயக்க தட்டவும்",
  library_playlists: "பட்டியல்கள்",
  library_liked_songs: "பிடித்த பாடல்கள்",
  library_history: "வரலாறு",
  library_new_playlist: "புதிய பட்டியல்",
  library_add_to_playlist: "பட்டியலில் சேர்",
  library_save: "சேமி",
  library_cancel: "ரத்து",
  library_delete: "நீக்கு",
  library_recently_played: "சமீபத்தில் கேட்டவை",
  profile_title: "சுயவிவரம்",
  profile_preferences: "விருப்பங்கள்",
  profile_ui_language: "மொழி",
  profile_audio_languages: "பாடல் மொழிகள்",
  profile_genres: "பிடித்த வகைகள்",
  profile_audio_quality: "ஒலி தரம்",
  profile_appearance: "தோற்றம்",
  profile_your_devices: "உங்கள் சாதனங்கள்",
  profile_save: "சேமி",
  profile_saved: "சேமிக்கப்பட்டது",
  profile_sign_in: "உள்நுழை",
  profile_sign_out: "வெளியேறு",
  home_continue_listening: "தொடர்ந்து கேளுங்கள்",
  home_resume: "தொடர்",
  empty_nothing_playing: "தற்போது எதுவும் இயங்கவில்லை",
  empty_no_search_results: "பாடல்கள் கிடைக்கவில்லை",
  empty_no_playlists: "இன்னும் பட்டியல்கள் இல்லை",
};

const ML: Partial<UiDictionary> = {
  nav_home: "ഹോം",
  nav_search: "തിരയുക",
  nav_music: "ലോക്കൽ",
  nav_library: "ലൈബ്രറി",
  nav_profile: "പ്രൊഫൈൽ",
  player_play: "പ്ലേ",
  player_pause: "താൽക്കാലികമായി നിർത്തുക",
  player_next: "അടുത്തത്",
  player_prev: "മുമ്പത്തേത്",
  player_resume: "തുടരുക",
  player_up_next: "അടുത്തത്",
  player_queue: "അടുത്തത്",
  player_devices: "ഉപകരണങ്ങൾ",
  connect_title: "ഉപകരണങ്ങൾ",
  connect_synced_badge: "",
  connect_active: "സജീവം",
  connect_online: "ലഭ്യമാണ്",
  connect_offline: "ഓഫ്‌ലൈൻ",
  connect_transfer: "ഇവിടെ കേൾക്കുക",
  connect_this_device: "ഈ ഉപകരണം",
  connect_listening_on_this: "ഈ ഉപകരണത്തിൽ കേൾക്കുന്നു",
  connect_playing_on: "പ്ലേ ചെയ്യുന്നത്",
  devices_rename: "പേരുമാറ്റുക",
  devices_remove: "നീക്കം ചെയ്യുക",
  devices_tap_to_play: "ഈ ഉപകരണത്തിൽ കേൾക്കാൻ ടാപ്പ് ചെയ്യുക",
  library_playlists: "പ്ലേലിസ്റ്റുകൾ",
  library_liked_songs: "ഇഷ്ടപ്പെട്ട ഗാനങ്ങൾ",
  library_history: "ചരിത്രം",
  library_new_playlist: "പുതിയ പ്ലേലിസ്റ്റ്",
  library_add_to_playlist: "പ്ലേലിസ്റ്റിൽ ചേർക്കുക",
  library_save: "സേവ്",
  library_cancel: "റദ്ദാക്കുക",
  library_delete: "നീക്കം ചെയ്യുക",
  library_recently_played: "അടുത്തിടെ കേട്ടവ",
  profile_title: "പ്രൊഫൈൽ",
  profile_preferences: "മുൻഗണനകൾ",
  profile_ui_language: "ഭാഷ",
  profile_audio_languages: "സംഗീത ഭാഷകൾ",
  profile_genres: "ഇഷ്ടപ്പെട്ട വിഭാഗങ്ങൾ",
  profile_audio_quality: "ശബ്ദ നിലവാരം",
  profile_appearance: "രൂപം",
  profile_your_devices: "നിങ്ങളുടെ ഉപകരണങ്ങൾ",
  profile_save: "സേവ്",
  profile_saved: "സേവ് ചെയ്തു",
  profile_sign_in: "സൈൻ ഇൻ",
  profile_sign_out: "ലോഗ് ഔട്ട്",
  home_continue_listening: "കേൾക്കുന്നത് തുടരുക",
  home_resume: "തുടരുക",
  empty_nothing_playing: "ഇപ്പോൾ ഒന്നും പ്ലേ ചെയ്യുന്നില്ല",
  empty_no_search_results: "ഗാനങ്ങൾ കണ്ടെത്തിയില്ല",
  empty_no_playlists: "ഇതുവരെ പ്ലേലിസ്റ്റുകളില്ല",
};

const HI: Partial<UiDictionary> = {
  nav_home: "होम",
  nav_search: "खोजें",
  nav_music: "लोकल",
  nav_library: "लाइब्रेरी",
  nav_profile: "प्रोफ़ाइल",
  player_play: "चलाएँ",
  player_pause: "रोकें",
  player_next: "अगला",
  player_prev: "पिछला",
  player_resume: "जारी रखें",
  player_up_next: "आगे आने वाले",
  player_queue: "आगे आने वाले",
  player_devices: "डिवाइस",
  connect_title: "डिवाइस",
  connect_synced_badge: "",
  connect_active: "चल रहा है",
  connect_online: "उपलब्ध",
  connect_offline: "ऑफ़लाइन",
  connect_transfer: "यहाँ चलाएँ",
  connect_this_device: "यह डिवाइस",
  connect_listening_on_this: "इस डिवाइस पर सुन रहे हैं",
  connect_playing_on: "चल रहा है",
  devices_rename: "नाम बदलें",
  devices_remove: "हटाएँ",
  devices_tap_to_play: "इस डिवाइस पर चलाने के लिए टैप करें",
  library_playlists: "प्लेलिस्ट",
  library_liked_songs: "पसंदीदा गाने",
  library_history: "इतिहास",
  library_new_playlist: "नई प्लेलिस्ट",
  library_add_to_playlist: "प्लेलिस्ट में जोड़ें",
  library_save: "सेव",
  library_cancel: "रद्द करें",
  library_delete: "हटाएँ",
  library_recently_played: "हाल ही में सुने गए",
  profile_title: "प्रोफ़ाइल",
  profile_preferences: "पसंद",
  profile_ui_language: "भाषा",
  profile_audio_languages: "संगीत भाषाएँ",
  profile_genres: "पसंदीदा शैलियाँ",
  profile_audio_quality: "साउंड क्वालिटी",
  profile_appearance: "दिखावट",
  profile_your_devices: "आपके डिवाइस",
  profile_save: "सेव",
  profile_saved: "सेव हो गया",
  profile_sign_in: "साइन इन",
  profile_sign_out: "लॉग आउट",
  home_continue_listening: "सुनना जारी रखें",
  home_resume: "जारी रखें",
  empty_nothing_playing: "अभी कुछ नहीं चल रहा है",
  empty_no_search_results: "कोई गाना नहीं मिला",
  empty_no_playlists: "अभी कोई प्लेलिस्ट नहीं है",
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

export function formatQualityLabel(
  quality: string | null | undefined,
  lang?: string | null,
): string {
  if (quality === "96kbps" || quality === "LOW") return translate(lang, "quality_low");
  if (quality === "160kbps" || quality === "MEDIUM") {
    return translate(lang, "quality_standard");
  }
  if (quality === "LOSSLESS") return translate(lang, "quality_lossless");
  return translate(lang, "quality_high");
}
