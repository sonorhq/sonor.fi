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
  /** Where it works: a platform list, or "Everywhere". Only the core list shows it. */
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

/** What Sonor does on any server it can connect to. */
export const CORE_FEATURES: Feature[] = [
  {
    id: "offline",
    title: "Offline downloads",
    text: "Keep albums, playlists and songs on the device and play them with no connection.",
    where: "Desktop · Android · iPhone",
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
    text: "Sonor finds your other Sonor devices on the same network. Control one from your own player: play, pause, skip, seek, volume, shuffle and repeat. Send your queue to another device and it carries on at the same song and second while this one pauses, or bring its queue here. Only your own sessions see each other, everything is encrypted with a key from your login, and nothing leaves your network. Works with Subsonic, Navidrome, Jellyfin and Emby servers.",
    where: "macOS · Windows · Linux · Android · iPhone",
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
    text: "Play your queue on a Chromecast, or on a DLNA speaker or TV, and keep controlling it from Sonor: play, pause, skip, seek and volume. On a Chromecast, the TV shows the song, the next ones and the lyrics. On iPhone, AirPlay speakers are in the same Devices list.",
    where: "Chromecast everywhere · DLNA on desktop and Android · AirPlay on iPhone",
    // No picture yet, so like devices it spans a row of the grid.
    flagship: true,
  },
  {
    id: "lyrics",
    title: "Synced lyrics",
    text: "Lyrics follow the line being sung. If your server has none, Sonor can look them up on LRCLIB, and you can switch that off. Under the cover, Now Playing shows the artist and the song's credits, when your server has them.",
    where: "Everywhere",
    flagship: true,
    image: {
      src: "/screenshots/features/lyrics.webp",
      width: 1600,
      height: 1005,
      alt: "Sonor's Lyrics panel beside an album page, with the line being sung highlighted word by word and the lines further away blurred.",
      ready: true,
      phone: {
        src: "/screenshots/phone/lyrics.webp",
        alt: "Synced lyrics on the phone, with the line being sung highlighted and the lines further away blurred.",
        ready: true,
      },
    },
  },
  {
    id: "likes",
    title: "Likes, ratings and top songs",
    text: "Like songs, albums and artists on your server, and rate songs from one to five on Subsonic and Navidrome servers. Artist pages show their most played songs.",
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
    title: "Gapless playback",
    text: "Albums and continuous mixes run straight through, with no silence between tracks.",
    where: "Everywhere",
  },
  {
    id: "car",
    title: "CarPlay and Android Auto",
    text: "Browse your library and play from the car's own screen.",
    where: "iPhone · Android",
  },
  {
    id: "siri",
    title: "Siri",
    text: "Ask Siri to play an album, artist, playlist or song from your library.",
    where: "iPhone",
  },
  {
    id: "scrobbling",
    title: "Scrobbling, with a switch",
    text: "Plays count on your server and in the services it reports to. Switch reporting off to listen anonymously.",
    where: "Everywhere",
  },
  {
    id: "playlists",
    title: "Playlists and queue",
    text: "Make playlists, rename them, reorder their songs and add whole albums. Play next or add to the queue, and pick up where you left off when you open Sonor again.",
    where: "Everywhere",
  },
  {
    id: "radio",
    title: "Radio from any song",
    text: "Start a radio from a song, album or artist, and the queue fills with similar music from your server.",
    where: "Everywhere",
  },
  {
    id: "updates",
    title: "Updates in the app",
    text: "Sonor tells you when a new version is out. On macOS, Windows, Android and the Linux AppImage it downloads the update, checks it and installs it for you.",
    where: "Desktop · Android · iPhone through TestFlight",
  },
  {
    id: "phone-controls",
    title: "Lock screen and headphones",
    text: "The lock screen, Control Centre or the notification, and your headphones control playback. Music pauses for a call and when headphones are unplugged.",
    where: "Android · iPhone",
  },
  {
    id: "cache",
    title: "Songs ahead",
    text: "The next songs in the queue are fetched in advance, so they start without a wait. You choose how many and how much space they use, and Sonor fetches fewer on mobile data.",
    where: "Everywhere",
  },
  {
    id: "media-keys",
    title: "Media keys and Now Playing",
    text: "Your keyboard's media keys control playback on every desktop. The track also shows in Now Playing on macOS and Linux.",
    where: "macOS · Windows · Linux",
  },
  {
    id: "tray",
    title: "System tray",
    text: "Play, pause and skip from the tray. Closing the window can hide Sonor there instead of quitting.",
    where: "macOS · Windows · Linux",
  },
  {
    id: "privacy",
    title: "Privacy choices",
    text: "Switch off online lyric lookups and play reporting separately. Passwords are kept in the system keychain where there is one.",
    where: "Everywhere",
  },
  {
    id: "accent",
    title: "Accent colour and app icon",
    text: "Pick an accent colour in Settings and the app icon follows it: on the Dock (macOS), the taskbar (Windows), the window icon (Linux; the app menu keeps the original), and the home screen (Android and iPhone). Android and iPhone use the nearest preset colour.",
    where: "macOS · Windows · Linux · Android · iPhone",
    visual: "accent-icons",
  },
];

/** Music discovery: what Sonor shows when the server has a discovery provider (Octo, octo-fiesta or Aurral today). Nothing here shows on other servers. */
export const DISCOVERY_FEATURES: Feature[] = [
  {
    id: "discovery",
    title: "Mixes, stations and charts",
    wide: true,
    text: "Mixes made for you appear on Home, with more on Discover, beside your library: by genre, artist, mood or decade, depending on your server. Charts have their own page, reached from Discover. Stations that keep playing and charts by country need Octo.",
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
    text: "Search also finds music your server doesn't have yet, marked so you can tell, and you can play it. With Aurral, search finds artists and albums, and songs you don't have play a 30-second preview.",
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
    text: "Tap Add to library on a song or album you don't have, and your server fetches it with the tools it is connected to, such as Soulseek. It is added to your library, and the acquisitions drawer shows how each request is going. On Aurral, your account needs permission to add music.",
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
    text: "When your server finds several copies of a song, you see what each source offers and pick the one to get. Octo shows their quality, format, size and source. On Aurral, an account allowed to manage downloads can do this for a song that failed to download, or to replace one you have.",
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
    text: "In a family, adding can wait for the owner's approval. Members see their requests and the weekly limit, and can cancel a pending one. Save-only members can save links, but not add copies.",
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
  "Plex servers",
  "Local music files",
  "App Store, Google Play and Microsoft Store",
  "Companion services, such as Lidarr",
  "Endless radio on Aurral",
];
