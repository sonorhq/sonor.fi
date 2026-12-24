// Every claim here must match the app today; change it together with features.ts.
import { FeatureImage } from "../../src/components/Features";
import { DISCOVERY_FEATURES } from "../../src/features";

const discovery = DISCOVERY_FEATURES.find((f) => f.id === "discovery")!;
const copies = DISCOVERY_FEATURES.find((f) => f.id === "copies")!;

export default function Page() {
  return (
    <article className="narrow-page doc">
      <h1>Discover new music for your self-hosted library</h1>

      <p>
        Sonor plays the music on your own server. With music discovery it also shows what you don't have yet: you can play
        it, and ask your server to add it to your library.
      </p>

      <FeatureImage feature={discovery} />

      <h2>What music discovery in Sonor gives you</h2>
      <ul>
        <li>Mixes made for you, by genre, artist, mood or decade, depending on your server.</li>
        <li>Stations that keep playing, with Octo.</li>
        <li>Charts: by country with Octo, or for your server's region and by genre with Aurral.</li>
        <li>Search beyond your library, with the music you don't have marked.</li>
        <li>Add to library, with a drawer that shows how each request is going, except on octo-fiesta.</li>
        <li>A choice of copy: with Octo, or on Aurral for admins and accounts allowed to add music.</li>
      </ul>

      <h2>What you need: a discovery provider</h2>
      <p>
        Discovery comes from software on your server's side, which Sonor calls a discovery provider. Octo and Aurral work
        today, octo-fiesta does with an up-to-date build, and more are planned. Sonor shows only what your server
        supports. On a plain Subsonic, Navidrome, Jellyfin, Emby or Plex server none of this appears.
      </p>

      <h3>Octo, for Navidrome</h3>
      <p>
        <a href="https://github.com/winters27/octo" target="_blank" rel="noopener noreferrer">Octo</a> is an extension that
        runs in front of Navidrome. It gives Sonor the most discovery: mixes, stations, charts by country, search you can
        play, and adding music with a choice of copy. It also adds family requests that wait for the owner's approval, a
        choice of lyric sources, and animated covers on some albums.
      </p>

      <h3>Aurral</h3>
      <p>
        <a href="https://github.com/lklynet/aurral" target="_blank" rel="noopener noreferrer">Aurral</a> is a music server
        with its own discovery. You sign in as you would to any Subsonic server, and Sonor adds its mixes made for you,
        playlists by genre, mood and decade, playlists shared from other Aurral servers, and charts for your server's
        region and for each genre. Search finds artists and albums you don't have. Their songs play whole when Aurral
        (3.5 or later) can provide them, and a 30-second preview otherwise. Adding music and choosing another copy need an admin or
        an account that may add music; before Aurral 3.5, choosing a copy needs access to playlists. Aurral's plugin actions show in a song's menu.
      </p>

      <h3>octo-fiesta, for Navidrome</h3>
      <p>
        <a href="https://github.com/V1ck3s/octo-fiesta" target="_blank" rel="noopener noreferrer">octo-fiesta</a> runs in front
        of Navidrome and adds a streaming catalogue to search. Catalogue songs are marked, and playing one, or tapping
        Add to library, adds it to your library.
      </p>

      <h2>How adding music to your library works</h2>
      <p>
        When you tap Add to library, Sonor passes the request to your server, which looks for a copy with the tools its
        owner connected to it, such as Soulseek. The acquisitions drawer shows each request from queued to done, or why
        it failed (not on octo-fiesta).
      </p>

      <FeatureImage feature={copies} />

      <p>
        Sonor itself never downloads music from the internet. What your server fetches, and from where, is up to whoever
        runs it.
      </p>

      <h2>Get Sonor</h2>
      <p>
        Sonor is in public beta for macOS, Windows, Linux, Android, iPhone and iPad. <a href="/#download">Download Sonor for your
        platform</a>, or see <a href="/#features">the music player's features</a>.
      </p>
    </article>
  );
}
