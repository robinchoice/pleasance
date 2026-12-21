'use strict';

// ── Page meta (title + description) ───────────────────────────────────────
const I18N_META = {
  home: {
    title: {
      de: 'Software, die dir gehört — Pleasance',
      en: 'Software that\'s yours — Pleasance',
    },
    desc: {
      de: 'Software, die dir gehört: quelloffen, selbst betreibbar, deine Daten bleiben deine. Lieblingsdöner, Songgate, Savor und Music Hub von Robin Wahl aus Freiburg, mit KI-Agenten gebaut.',
      en: 'Software that\'s yours: open source, self-hostable, your data stays yours. Lieblingsdöner, Songgate, Savor and Music Hub by Robin Wahl from Freiburg, Germany, built with AI agents.',
    },
  },
};

// ── Texts ──────────────────────────────────────────────────────────────────
const I18N = {
  skip: { de: 'Zum Inhalt springen', en: 'Skip to content' },

  nav: {
    label: { de: 'Hauptnavigation', en: 'Main navigation' },
    home:  { de: 'Pleasance, zur Startseite', en: 'Pleasance, to the home page' },
    theme: { de: 'Dunkles Farbschema', en: 'Dark colour scheme' },
  },
  footer: {
    impressum:   { de: 'Impressum',   en: 'Imprint' },
    datenschutz: { de: 'Datenschutz', en: 'Privacy' },
  },

  // ── index.html ────────────────────────────────────────────────────────────
  home: {
    h1:   { de: 'Software, die dir gehört.', en: 'Software that\'s yours.' },
    lead: {
      de: 'Hi, ich bin <a href="https://www.linkedin.com/in/robinwahl359">Robin Wahl</a> aus Freiburg. Meine Apps sind quelloffen. Du kannst sie ändern und selbst betreiben.',
      en: 'Hi, I’m <a href="https://www.linkedin.com/in/robinwahl359">Robin Wahl</a> from Freiburg, Germany. My apps are open source. You can change them and run them yourself.',
    },
    music: {
      de: 'Schick mir einen Song über <a href="#songgate" aria-haspopup="dialog">Songgate</a>. Wenn’s dein eigener ist, kannst du mir in <a href="#musichub" aria-haspopup="dialog">Music Hub</a> zeigen, was bei 1:43 mit dem Bass passiert.',
      en: 'Send me a song via <a href="#songgate" aria-haspopup="dialog">Songgate</a>. If it’s one of yours, show me what happens to the bass at 1:43 in <a href="#musichub" aria-haspopup="dialog">Music Hub</a>.',
    },
    food: {
      de: 'Und wenn du weißt, wo es den besten Döner gibt, sag’s mir auf <a href="#doener" aria-haspopup="dialog">Lieblingsdöner</a>.',
      en: 'And if you know where to get the best döner, tell me on <a href="#doener" aria-haspopup="dialog">Lieblingsdöner</a>.',
    },
    build: {
      de: 'In <a href="#savor" aria-haspopup="dialog">Savor</a> programmiere ich mit KI-Agenten.',
      en: 'I build all of this with AI agents in <a href="#savor" aria-haspopup="dialog">Savor</a>.',
    },
    avatar: {
      de: 'Robins GitHub-Profilbild als ASCII-Grafik. Ein Fluggerät mit ausgebreiteten Flügeln.',
      en: 'Robin’s GitHub avatar in ASCII. A flying machine with outstretched wings.',
    },
    back: { de: 'Zurück', en: 'Back' },
    terminal: { de: 'Terminalansicht', en: 'Terminal view' },
  },

  apps: {
    code: { de: 'Quellcode', en: 'Source code' },
    doener: {
      tagline: { de: 'Der beste Döner deiner Stadt.', en: 'The best döner in your city.' },
      text: {
        de: 'Leute aus deiner Gegend bewerten Soße, Fleisch, Salat und Brot, daraus entsteht das Ranking der Stadt. Neu im App Store und bei Google Play.',
        en: 'People near you rate sauce, meat, salad and bread, and that becomes the ranking of your city. New on the App Store and Google Play.',
      },
      web: { de: 'Im Browser', en: 'In the browser' },
    },
    songgate: {
      tagline: { de: 'Musik teilen, egal wer was hört.', en: 'Share music, whatever they listen on.' },
      text: {
        de: 'Füg einen Link zu Song, Album oder Podcast ein, Songgate findet ihn bei Spotify, Apple Music, YouTube Music, Deezer und TIDAL. Ohne Konto, Kontakte und Gruppen bleiben auf deinem Gerät.',
        en: 'Paste a link to a song, album or podcast and Songgate finds it on Spotify, Apple Music, YouTube Music, Deezer and TIDAL. No account, friends and groups stay on your device.',
      },
      open: { de: 'Songgate öffnen', en: 'Open Songgate' },
    },
    savor: {
      tagline: { de: 'Deine Coding-Agents. Auf deinem Rechner.', en: 'Your coding agents. On your own machine.' },
      text: {
        de: 'Ein Arbeitsplatz für Claude Code, Codex und OpenCode auf dem eigenen Rechner: Jede Aufgabe endet mit einem klaren Ergebnis, den Fragen an dich und den nächsten Schritten. Für Linux, macOS und Windows, die App fürs Handy ist im Test.',
        en: 'A workspace for Claude Code, Codex and OpenCode on your own computer: every task ends with one clear result, the questions that need you, and next steps. For Linux, macOS and Windows, the phone app is in testing.',
      },
      download: { de: 'Herunterladen', en: 'Download' },
      more:     { de: 'Mehr über Savor', en: 'More about Savor' },
    },
    musichub: {
      tagline: { de: 'Versionen für Musik. Ohne Chaos.', en: 'Versions for music. Without the chaos.' },
      text: {
        de: 'Jede Fassung eines Tracks an einem Ort, Kommentare auf der Sekunde, und am Ende ist klar, welcher Mix freigegeben ist. Music Hub ist noch im Test, einen Zugang gibt es auf Anfrage.',
        en: 'Every version of a track in one place, comments pinned to the second, and in the end it is clear which mix is approved. Music Hub is still in testing, access is available on request.',
      },
      ask: { de: 'Testzugang anfragen', en: 'Request test access' },
    },
  },

  // ── hosting-agb.html ──────────────────────────────────────────────────────
  agb: {
    note: { de: 'Verbindlich ist die deutsche Fassung.', en: 'These terms are available in German only. The German version is binding.' },
  },
};
