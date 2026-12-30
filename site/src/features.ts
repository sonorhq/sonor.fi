// The feature copy of the home page. Each claim here is something the app does today; the things still
// on the way are in COMING. An entry's picture shows only when `ready` is true, so a picture can be added
// before its file exists (like the app screenshots in screenshots.ts). Where the picture goes depends on the
// layout: a flagship row, a card or a text band.

import type { PhoneShot } from "./shots";

export interface FeatureImage {
  /** The file under public/screenshots/, WebP. */
  src: string;
  /** The file's pixel size, so the browser reserves the space before it loads. */
  width: number;
  height: number;
  /** Describes what the picture shows; read by screen readers. */
  alt: string;
  ready: boolean;
  /** A phone shot beside the picture, when the feature has one; it shows only when its own `ready` is true. */
  phone?: PhoneShot;
}

export interface Feature {
  id: string;
  title: string;
  text: string;
  /**
   * Where it works: "Everywhere" (desktop, Android, iPhone and iPad), "Desktop" (macOS, Windows and Linux),
   * or the exact platforms when it works on only some of them. Only the core list shows it.
   */
  where?: string;
  image?: FeatureImage;
  /** A built-in picture drawn in the page instead of a screenshot. */
  visual?: "accent-icons";
  /** A discovery feature only one provider gives, e.g. "Needs Octo". */
  needs?: string;
  /** Shown as a large row with its picture on the home page; the others go to the compact grid. */
  flagship?: boolean;
  /** A discovery feature shown as a wide card, two across. */
  wide?: boolean;
}

/** The accent presets shown on the accent block, with the brand kit's dark tile for each (docs/brand/README.md). */
export const ACCENT_ICONS = [
  { name: "Sonor orange", accent: "#f4743b", tile: "#291006" },
  { name: "Rose", accent: "#f43f5e", tile: "#2a0f11" },
  { name: "Violet", accent: "#8b5cf6", tile: "#19142b" },
  { name: "Blue", accent: "#3b82f6", tile: "#0b182d" },
  { name: "Teal", accent: "#14b8a6", tile: "#001e1a" },
  { name: "Green", accent: "#22c55e", tile: "#071e0d" },
];

/** The picture of a feature, when it has one that is ready to show. */
export function readyImage(feature: Feature): FeatureImage | undefined {
  return feature.image?.ready ? feature.image : undefined;
}

/** A flagship needs its picture: without one it falls back to the grid. */
export function isFlagship(feature: Feature): boolean {
  return Boolean(feature.flagship && readyImage(feature));
}

/** What Sonor does on the servers it connects to; each text names any server that lacks the feature. */
export const CORE_FEATURES: Feature[] = [
  {
    id: "offline",
    title: "Offline downloads",
    text: "Keep albums, playlists, songs and everything you like on the device and play them with no connection. A downloaded playlist follows the one on your server. On Plex, the server must allow sync; on Jellyfin and Emby, your account must be allowed to download.",
    where: "Everywhere",
    flagship: true,
    image: {
      src: "/screenshots/features/offline.webp",
      width: 1600,
      height: 1005,
      alt: "The Downloads tab of Your Library in Sonor, listing the albums and a playlist kept on the device for offline play.",
      ready: true,
      phone: {
        src: "/screenshots/phone/offline.webp",
        alt: "The Downloads tab of the library on the phone, listing four albums and a playlist kept on the device.",
        ready: true,
      },
    },
  },
  {
    id: "devices",
    title: "Play on your other devices",
    text: "Control your other Sonor devices on the same network, or move the queue between them, carrying on at the same second. Each device signs in to the same server and account, with the password or API key saved. Encrypted, and nothing leaves your network. Works with Subsonic, Navidrome, Jellyfin and Emby servers, not Plex.",
    where: "Everywhere",
    flagship: true,
    // The picture waits for a retake without personal names; the entry stays so the file can drop in.
    image: {
      src: "/screenshots/features/devices.webp",
      width: 1600,
      height: 1005,
      alt: "Sonor on a Mac playing a playlist with the Devices list open, showing an iPhone it can send to, bring from or control; beside it, the iPhone controls the Mac, with the Mac's queue and \"Playing on\" the Mac.",
      ready: false,
    },
  },
  {
    id: "cast",
    title: "Cast to speakers and TVs",
    text: "Play your queue on a Chromecast or a DLNA speaker or TV, and control it from Sonor. On a Chromecast, the TV shows the song, what's next and the lyrics.",
    where: "Chromecast everywhere · DLNA on desktop and Android · AirPlay on iPhone and iPad",
    // No picture yet, so like devices it spans a row of the grid.
    flagship: true,
  },
  {
    id: "lyrics",
    title: "Synced lyrics",
    text: "Lyrics follow the line being sung. If your server has none, as with Plex and Emby, Sonor gets them from LRCLIB. For lyrics in Japanese, Chinese, Korean, Cyrillic, Greek and Indian scripts, Sonor adds a line in Latin letters under each one, made on your device; Japanese kanji need a one-time dictionary download.",
    where: "Everywhere",
    flagship: true,
    image: {
      src: "/screenshots/features/lyrics.webp",
      width: 1600,
      height: 1005,
      alt: "Sonor's Lyrics panel beside an album page, with the Japanese line being sung highlighted word by word, the same line in Latin letters under it, and the lines further away blurred.",
      ready: true,
      phone: {
        src: "/screenshots/phone/lyrics.webp",
        alt: "Synced lyrics on the phone, with the Japanese line being sung highlighted, the same line in Latin letters under it, and the lines further away blurred.",
        ready: true,
      },
    },
  },
  {
    id: "likes",
    title: "Likes, ratings and top songs",
    text: "Like songs, albums and artists on Subsonic, Navidrome, Jellyfin and Emby, and rate songs one to five on Subsonic, Navidrome and Plex. Artist pages show their most played songs.",
    where: "Everywhere",
    flagship: true,
    image: {
      src: "/screenshots/features/lyrics-top.webp",
      width: 1600,
      height: 1005,
      alt: "An artist page in Sonor with the Popular list of top songs, most played on Last.fm.",
      ready: true,
      phone: {
        src: "/screenshots/phone/lyrics-top.webp",
        alt: "An artist page on the phone with its Popular list of most played songs from Last.fm.",
        ready: true,
      },
    },
  },
  {
    id: "gapless",
    title: "Gapless, speed and sleep timer",
    text: "No silence between tracks. Play from half to double speed with the pitch kept, except for radio stations and while casting. Set a sleep timer by minutes or by songs.",
    where: "Everywhere",
  },
  {
    id: "volume-normalisation",
    title: "Equaliser and volume normalisation",
    text: "Shape the sound with a ten-band equaliser, from a preset or your own curve. Even out the loudness from song to song with their ReplayGain tags, by track or by album, with a pre-amp, or with the loudness Jellyfin measured. Both are in Settings, under Listening.",
    where: "Desktop",
  },
  {
    id: "car",
    title: "CarPlay and Android Auto",
    text: "Browse and play from the car's own screen, or ask by voice. Downloaded albums and playlists play there too, with no connection.",
    where: "Android · iPhone",
  },
  {
    id: "siri",
    title: "Siri",
    text: "Ask Siri for an album, artist, playlist or song.",
    where: "iPhone · iPad",
  },
  {
    id: "scrobbling",
    title: "Scrobbling, with a switch",
    text: "Plays count on your server and the services it reports to; switch that off to listen anonymously. Or connect ListenBrainz, or a server that speaks its API such as Maloja or Koito, in Settings. Sonor then sends your plays straight to it, whatever that switch says, and keeps them for later when you're offline.",
    where: "Everywhere",
  },
  {
    id: "playlists",
    title: "Playlists",
    text: "Make, copy, sort and reorder playlists, and clear out repeated songs. Add a whole album, artist or playlist at once, or a song to the last playlist you used. Sonor asks before adding a song a playlist already has.",
    where: "Everywhere",
  },
  {
    id: "queue",
    title: "Queue",
    text: "Queue songs, albums and artists next or last, keep the whole queue as a playlist, and pick up where you left off.",
    where: "Everywhere",
  },
  {
    id: "share",
    title: "Share links",
    text: "Copy a link to a song, album or playlist, or send it from the phone's share menu. On Subsonic and Navidrome servers that allow sharing, and on Octo and octo-fiesta.",
    where: "Everywhere",
  },
  {
    id: "radio",
    title: "Radio from any song, and radio stations",
    text: "Start from a song, album or artist, and the queue fills with similar music from your server; not on Plex. Sonor also plays the internet radio stations saved on a Subsonic or Navidrome server, and shows the song a station sends.",
    where: "Everywhere",
  },
  {
    id: "updates",
    title: "Auto-updates",
    text: "Sonor tells you when a new version is out, and installs it for you on macOS, Windows, Android and the Linux AppImage. On iPhone and iPad it takes you to the update.",
    where: "Everywhere",
  },
  {
    id: "phone-controls",
    title: "Lock screen and headphones",
    text: "Control playback from the lock screen, the notification and your headphones. Music pauses for calls and when headphones are unplugged.",
    where: "Android · iPhone · iPad",
  },
  {
    id: "cache",
    title: "Songs ahead",
    text: "The next songs load in advance and start without a wait. You set how many, and Sonor fetches fewer on mobile data.",
    where: "Everywhere",
  },
  {
    id: "media-keys",
    title: "Media keys and Now Playing",
    text: "Media keys control playback. The track also shows in Now Playing on macOS and Linux.",
    where: "Desktop",
  },
  {
    id: "tray",
    title: "System tray",
    text: "Play, pause and skip from the tray. Closing the window can hide Sonor there.",
    where: "Desktop",
  },
  {
    id: "privacy",
    title: "Privacy choices",
    text: "Separate switches for online lyrics and play reporting. Passwords and sign-in tokens go in the system keychain where there is one.",
    where: "Everywhere",
  },
  {
    id: "discord",
    title: "Discord presence",
    text: "Off until you turn it on under Privacy in Settings. Your Discord profile then shows the song you're playing, with its progress. It talks only to the Discord app on the same computer.",
    where: "Desktop",
  },
  {
    id: "accent",
    title: "Accent colour and app icon",
    text: "Pick an accent colour and the app icon follows it. Android, iPhone and iPad use the nearest preset, and the Linux app menu keeps the original.",
    where: "Everywhere",
    visual: "accent-icons",
  },
];

/** Music discovery: what Sonor shows when the server has a discovery provider (Octo, octo-fiesta or Aurral). Nothing here shows on other servers. */
export const DISCOVERY_FEATURES: Feature[] = [
  {
    id: "discovery",
    title: "Mixes, stations and charts",
    wide: true,
    text: "Mixes made for you, by genre, artist, mood or decade, depending on your server, and a charts page. Stations that keep playing and charts by country need Octo.",
    image: {
      src: "/screenshots/features/discovery.webp",
      width: 1600,
      height: 1005,
      alt: "Music discovery in Sonor: the Charts page for the United States, with the Top songs list and the play queue open on the right.",
      ready: true,
      phone: {
        src: "/screenshots/phone/discovery.webp",
        alt: "Discover new music on the phone: the top songs chart with genre and country filters.",
        ready: true,
      },
    },
  },
  {
    id: "search",
    title: "Search beyond your library",
    wide: true,
    text: "Search also finds music you don't have, marked so you can tell, and you can play it. With Aurral it finds artists and albums; their songs play whole when Aurral (3.5 or later) can provide them, and a 30-second preview otherwise.",
    image: {
      src: "/screenshots/features/search.webp",
      width: 1600,
      height: 1005,
      alt: "Searching Sonor for Creepy Nuts: songs and artists under Discover, each marked with a spark, with the Now Playing panel on the right.",
      ready: true,
      phone: {
        src: "/screenshots/phone/search.webp",
        alt: "Searching on the phone for Creepy Nuts: songs under Discover, each marked with a spark, and artists below.",
        ready: true,
      },
    },
  },
  {
    id: "acquire",
    title: "Add music to your library",
    text: "Tap Add to library and your server fetches the song or album with the tools connected to it, such as Soulseek. A drawer shows how each request is going, except on octo-fiesta. On Aurral, your account needs permission to add music.",
    image: {
      src: "/screenshots/features/acquire.webp",
      width: 1600,
      height: 1005,
      alt: "Search results in Sonor with an Add to library button, one album marked Waiting, and the Acquisitions drawer listing each requested song and its place in the queue.",
      ready: true,
    },
  },
  {
    id: "copies",
    title: "Choose the copy you want",
    text: "When your server finds several copies of a song, pick the one to get. Octo shows quality, format, size and source. On Aurral, admins and accounts allowed to add music (to access playlists, before Aurral 3.5) can do this for a failed song, or to replace one you have.",
    image: {
      src: "/screenshots/features/copies.webp",
      width: 1600,
      height: 929,
      alt: "Adding music to your library in Sonor: the Choose a copy dialog lists copies of a song with their format, size and source. The sources' usernames are blurred.",
      ready: true,
    },
  },
  {
    id: "family",
    title: "Family requests",
    text: "Adding can wait for the owner's approval. Members see their requests and the weekly limit, and can cancel a pending one.",
    needs: "Needs Octo",
  },
  {
    id: "lyric-sources",
    title: "Lyric sources and animated covers",
    text: "Choose another lyric source when the first one is wrong. Some albums have animated covers.",
    needs: "Needs Octo",
  },
];

/** Things on the way. Not in the app yet. */
export const COMING: string[] = [
  "Local music files",
  "App Store, Google Play and Microsoft Store",
];
