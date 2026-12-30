// The privacy policy. Every claim here is checked against the app and Worker code; change them together.
const CONTACT = "privacy@sonor.fi";
// PostHog's event retention for the project: the free plan's 24 months (Settings › Data retention). Change it with the plan.
const POSTHOG_RETENTION = "two years";

export default function Page() {
  return (
    <article className="narrow-page policy">
      <h1>Privacy policy</h1>
      <p className="updated">Last updated: 30 December 2026</p>

      <p>
        Sonor is a music player for servers you choose. It has no accounts and no ads, and the app carries no
        third-party analytics, tracking or crash-reporting tools. The website counts page views without cookies, as
        described below. This page says what leaves your device, where it goes and why.
      </p>

      <h2>In short</h2>
      <ul>
        <li>
          Your library, passwords and listening stay between your device and your own music server. Plex is the
          exception: sign-in goes through plex.tv, and a server reachable only through Plex's relay sends its traffic
          through Plex.
        </li>
        <li>
          From the app, only the update check reaches us. We count those checks in total, and you can turn them off.
        </li>
        <li>The website counts page views through PostHog, and visits through Cloudflare, only in total. Nothing is stored on your device.</li>
        <li>A few optional features contact other services straight from your device. Each one has a switch.</li>
      </ul>

      <h2>Who we are</h2>
      <p>
        Sonor is made by Òscar Casajuana, who decides how the data on this page is handled (the controller). Contact:{" "}
        <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.
      </p>

      <h2>The update check</h2>
      <p>
        The desktop (macOS, Windows, Linux), Android, iPhone and iPad builds we publish ask <code>api.sonor.fi</code> for the
        latest release a minute after they start, then once a day while they run, and when you press Check. iPhone and iPad
        builds are told about the latest TestFlight build, which TestFlight installs, and never fall back to GitHub.
      </p>
      <p>Each check sends:</p>
      <ul>
        <li>the app version and the commit it was built from;</li>
        <li>the operating system, the processor type, and whether it's desktop, Android, or an iPhone or iPad;</li>
        <li>the build's expiry date, for betas;</li>
        <li>
          your language, as a short tag such as <code>ca-ES</code>.
        </li>
      </ul>
      <p>
        Our server records each check with those values, the time, and a hash of your IP address. The hash mixes your
        address with a random value (a salt) that is replaced every calendar month, and the old salt is deleted. We
        don't store your IP address, any other header, or request logs.
      </p>
      <p>
        <strong>The honest limit:</strong> while a month's salt exists, someone with access to our Cloudflare account
        could use it to work out which IP address made a hash, so until then the hash is a pseudonym, not anonymous.
        Cloudflare also keeps about 30 days of backups of that storage, so a deleted salt could be restored within
        that time. After that, the hashes can't be linked to you or to each other across months.
      </p>
      <p>
        <strong>Why:</strong> to tell you when a new version is out, since betas expire, and to count how many people
        use each version and platform, so we know what to support. We only look at totals, and keep daily totals as described below.{" "}
        <strong>Legal basis:</strong> our legitimate interest (GDPR article 6(1)(f)). You can object at any time: turn
        off Settings › About › Check for updates, and nothing is sent.
      </p>
      <p>
        If <code>api.sonor.fi</code> doesn't answer, desktop and Android builds ask GitHub's public API for the releases instead, without
        any of the values above. On those builds, when you press Update, the new version is downloaded from GitHub. GitHub sees your IP
        address, as it does for any visitor.
      </p>

      <h2>What the app sends to others</h2>
      <h3>Your music server</h3>
      <p>
        Sonor talks to the servers you add: Navidrome and other Subsonic or OpenSubsonic servers, Jellyfin, Emby or Plex. It
        sends your username and password or token to sign in, asks for your library, covers and audio, and lyrics where
        the server has them, and reports what you play unless you turn off Settings › Listening › Report plays to the
        server. Jellyfin, Emby and Plex also get a random ID that this install makes for itself. Whoever runs your
        server handles this data, including anything the server passes on, such as plays it reports to other services.
        None of it reaches us.</p>
      <h3>Plex</h3>
      <p>
        Every Plex sign-in goes through plex.tv, even when you type a server address. The address only picks the
        server: before the sign-in, Sonor asks that server to identify itself, and that request carries the install's
        random ID. Plex's sign-in page at app.plex.tv, which you open in your browser, gets the install's random ID and
        the sign-in code. When you approve, plex.tv gives Sonor a token for your account. Sonor uses it to read your
        account and your server list from plex.tv, and it may read your account name again when it connects.
      </p>
      <p>
        Every request to plex.tv and to a Plex server carries the app's name and version, a generic platform name and
        the install's random ID (a fixed probe ID while Sonor only checks an address), and, after sign-in, your token. A
        server that can only be reached through Plex's relay sends its traffic, library and audio included, through
        Plex's relay. Whoever runs the Plex server handles what it receives. None of it reaches us.
      </p>
      <h3>Lyrics from LRCLIB</h3>
      <p>
        When your server has no lyrics for a song, Sonor asks <a href="https://lrclib.net" target="_blank" rel="noopener noreferrer">LRCLIB</a> with the song's
        title, artist, album and length. LRCLIB sees your IP address. This is on by default; turn it off with Settings ›
        Privacy › Look up lyrics online.
      </p>
      <h3>The Japanese dictionary</h3>
      <p>
        Lyrics in other scripts are turned into Latin letters on your device, and the lyrics are sent nowhere for it.
        Reading Japanese kanji needs a dictionary, which Sonor downloads from GitHub only when you press Download.
        GitHub sees your IP address, as it does for any visitor.
      </p>
      <h3>Artist pictures from the web</h3>
      <p>
        Some servers link to artist pictures held by other image services. Sonor loads those pictures directly, so
        those services see your IP address and which artists you look at. This is on by default; turn it off with
        Settings › Privacy › Show pictures from the web, and only your server is asked. Album covers come from your
        server; other pictures may come from those services.
      </p>
      <h3>Song previews</h3>
      <p>
        Some servers offer short previews that stream from other services, such as Deezer, straight to your device.
        Those services see your IP address and which previews you play.
      </p>
      <h3>Octo</h3>
      <p>
        Octo is an optional extension that some Subsonic servers run, which adds discovery, charts, more lyrics sources
        and animated covers. If your server runs it, Sonor uses those features through your server. Octo may look
        things up on other services on its side, and may point Sonor to pictures or video hosted elsewhere, which Sonor
        then loads directly. Whoever runs that server decides how Octo handles your data.
      </p>
      <h3>Speakers and TVs</h3>
      <p>
        When you cast, the speaker or TV gets the song's title, artist, album and length, and its cover and the song
        itself, served from your phone or computer over your local network, never from your server. It never sees your
        server's address, your login or your token. A Chromecast showing Sonor's screen also gets the next songs, with
        their titles, artists, albums and covers, and the lyrics of the current and next songs. That screen loads from
        api.sonor.fi, which records nothing, and the Cast library loads from Google.
      </p>
      <h3>Your device</h3>
      <p>
        Media controls, the lock screen, CarPlay, Android Auto and Siri get the details of what is playing so they can
        show and control it. Your operating system handles them; Siri requests are handled by Apple under its terms.
      </p>
      <h3>Scrobbling</h3>
      <p>
        This is off until you connect a{" "}
        <a href="https://listenbrainz.org" target="_blank" rel="noopener noreferrer">ListenBrainz</a> account in Settings
        with your token. Sonor then tells ListenBrainz, from your device, each song when it starts, and again once it
        counts as played: the title, artist, album, length and track number, the song's MusicBrainz identifier when your
        server has it, when you played it, and the app's name and version. ListenBrainz sees your IP address. This works
        apart from Settings › Listening › Report plays to the server: disconnect to stop it. Plays that can't be sent wait on the device. The token is kept
        with your passwords. Disconnecting deletes the token and the plays still waiting. Internet radio and song
        previews are never sent. Another scrobbling service you connect in Settings, such as your own Maloja or Koito server, gets
        the same details at its address and sees your IP address.
      </p>
      <h3>Internet radio</h3>
      <p>
        A radio station saved on your server plays straight from the station's own address, so the station sees your IP
        address. Sonor sends it no sign-in details.
      </p>
      <h3>Discord</h3>
      <p>
        Discord presence is off by default. With Settings › Privacy › Show what I play on Discord on, Sonor gives the Discord
        app running on the same computer the title, artist, album and progress of the song you're playing, and Discord
        shows them on your profile. It shows nothing while paused or when plays aren't reported to the server. Nothing
        goes to Sonor or sonor.fi, and Sonor sends no covers, server names or links.
        Discord handles what it shows under its own privacy policy.
      </p>

      <h2>Other Sonor devices on your network</h2>
      <p>
        Sonor only looks for your other devices, and announces itself to them on your local network, once you choose
        to use Devices; your system may ask for permission to use the local network first. The announcement carries only
        a random-looking ID, a group code and a format number, never your name or the device's name. Every message
        between your devices is encrypted and signed with a key each device works out from your server address,
        username and saved password or API key, so only your own sessions can read them. Nothing of this leaves your
        local network or reaches us.
      </p>

      <h2>What stays on your device</h2>
      <ul>
        <li>
          Passwords and sign-in tokens go into your system's keychain (Keychain on macOS, iPhone and iPad, Credential
          Manager on Windows, the Secret Service on Linux, the Android keystore). If you choose file storage, or Linux has
          no keychain, they go into a file only your user can read, which is not encrypted. You can also choose not to
          save them.
        </li>
        <li>Your settings, server addresses and usernames, in Sonor's settings file.</li>
        <li>Caches of covers, lyrics and the next songs, and the songs you download for offline listening.</li>
      </ul>
      <p>Uninstalling Sonor and deleting its folders removes all of this. We never receive a copy.</p>

      <h2>Where to get Sonor</h2>
      <p>
        Desktop and Android builds are downloaded from <a href="https://github.com/sonorhq/sonor/releases">GitHub</a>,
        and the Android app is installed from that file, not from a store. iPhone and iPad builds come through Apple's
        TestFlight. GitHub and Apple handle the data of those downloads under their own privacy policies.
      </p>

      <h2>This website</h2>
      <p>
        sonor.fi runs on Cloudflare. It sets no cookies and loads no fonts, scripts or images from other sites. To
        suggest the right download, it reads the system details your browser sends with each visit, and keeps none of
        them. The release list comes from GitHub through our server, not from your browser. Cloudflare sees your IP
        address to deliver the page and protect it from attacks, and keeps its standard traffic statistics for us, such
        as the number of visits and the countries they come from, which we only see in total. That is handled under{" "}
        <a href="https://www.cloudflare.com/privacypolicy/" target="_blank" rel="noopener noreferrer">Cloudflare's privacy policy</a>.
      </p>
      <p>
        To see which pages are read and how people find the site, it runs PostHog's analytics script. The script is
        part of the site's own code, served from sonor.fi, and sends what it records to sonor.fi, which passes it on to
        PostHog. For each page you open and leave, it records the page address and title, the page you came from, how long
        you stay on each page, your browser and operating system with their versions, your device type, your screen and
        window size, and your language and time zone.
      </p>
      <p>
        PostHog counts unique visitors with a hash it makes on its servers from your IP address and browser, mixed with
        a random value (a salt) that changes every day and is then deleted. So your visits on different days can't be
        linked to each other. PostHog removes your IP address and browser string from each record, and nothing is
        stored on your device: no cookies, no local storage, no ID. We only look at totals.
      </p>
      <p>
        If your browser sends Global Privacy Control or Do Not Track, the script doesn't load and nothing is sent.
      </p>
      <p>
        <strong>Why:</strong> to know which pages people read and how they find the site. <strong>Legal basis:</strong>{" "}
        our legitimate interest (GDPR article 6(1)(f)). You can object at any time: turn on Global Privacy Control or Do
        Not Track, or block the script.
      </p>

      <h2>Who else handles the data</h2>
      <ul>
        <li>
          Cloudflare runs this website and api.sonor.fi for us, passes the website's page counts on to PostHog, stores
          the update check records and keeps the website's traffic statistics.
        </li>
        <li>
          PostHog, in its EU cloud in Frankfurt, keeps the website's page counts for us. See{" "}
          <a href="https://posthog.com/privacy" target="_blank" rel="noopener noreferrer">PostHog's privacy policy</a>.
        </li>
        <li>GitHub stores the daily totals of the update checks for us, in a private repository.</li>
        <li>
          GitHub, Apple, Google, LRCLIB, ListenBrainz or another scrobbling service when you connect it, the image services your server links to,
          the services that stream song previews, the radio stations you play, and your server's operator receive data
          from your device directly, as described above, under their own terms. We don't share or sell anything.
        </li>
      </ul>

      <h2>How long we keep it</h2>
      <p>
        Update check records are deleted after three months, which is how long Cloudflare Analytics Engine keeps them.
        Each month's salt is deleted when the month ends, with backups for up to about 30 days more.
      </p>
      <p>
        Once a day we count the checks of the day before: how many there were, from how many different hashes, and
        how they split by version, operating system and platform. We keep those daily totals without a time limit,
        to see how use changes over time. They hold no hashes, no IP addresses and nothing about a single device.
      </p>
      <p>
        PostHog keeps the website's page counts for {POSTHOG_RETENTION}, then deletes them. Each day's salt is gone once
        that day's visits are counted. We keep nothing else.
      </p>

      <h2>Your rights</h2>
      <p>
        Under the GDPR you can ask to access, correct or delete your data, and to restrict or object to its use. You
        can also complain to a data protection authority, such as the Spanish AEPD or the one where you live.
      </p>
      <p>
        In practice we hold no name, email or account for you. The update records can be found only through the hash
        of your IP address, so we can find yours only during the month they were made, and only if you tell us that
        address. Cloudflare doesn't let us delete single records, so they end when they expire after three months. To
        stop new records, turn off Check for updates.
      </p>
      <p>
        The website's page counts can't be tied to you: they hold no IP address and no ID from your device, and the
        daily hash can't be worked back to you. So there is nothing we could find to show you or delete.
      </p>

      <h2>Children</h2>
      <p>
        Sonor is not aimed at children, and we don't knowingly collect data from anyone, children included, beyond the
        update check and the website's page counts described above.
      </p>

      <h2>Changes</h2>
      <p>
        When Sonor starts sending something new, or this page changes in a way that matters, we update it here and
        change the date at the top. The history of this page is public on{" "}
        <a href="https://github.com/sonorhq/sonor.fi">GitHub</a>.
      </p>

      <h2>Contact</h2>
      <p>
        Questions or requests about your data: <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.
      </p>
    </article>
  );
}
