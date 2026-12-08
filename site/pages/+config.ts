import vikeReact from "vike-react/config";
import type { Config } from "vike/types";

export default {
  extends: vikeReact,
  lang: "en",
  description: "Sonor is a music player for Subsonic, OpenSubsonic (Navidrome and the like), Jellyfin, Emby and Plex servers, on macOS, Windows, Linux, Android, iPhone and iPad.",
} satisfies Config;
