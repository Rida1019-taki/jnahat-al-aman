# Jnahat l-Aman — أجنحة الأمان

Information, rights and referral for women and girls facing violence in Morocco. Reading options are French, Moroccan Darija, Standard Arabic and English. The formal Arabic interface retains some Moroccan guides and local-assistant replies in Darija, rather than silently translating safety guidance or personal accounts. Public reading needs no account. Usage counts are opt-in; private messaging is closed by default.

The home page has three choices: **see emergency numbers**, **find help nearby** and **find a starting point**. Opening a choice does not place a call, ask for a location, or require an account. **Tout le site** (`#/explorer`) opens the full illustrated guide, its navigation and display settings. The guide still covers **Understand** → **Assess** → **Protect** → **Connect**.

## Features

### Finding the way
The web and Android apps share one home page. Older bookmarks for `#/qrib`, `#/khatar`, and `#/tnffes` or `#/aman` still open the directory, danger assessment and breathing page respectively.

- **Par où commencer** (`#/commencer`): two labelled call buttons (19, police in cities; 177, gendarmerie outside cities) precede the questions. Read-aloud includes the current question and each choice; changing steps stops it. Readers under 18 can open their guide without answering. The four-entry journey has Back and Restart controls and keeps choices in memory only (`src/data/journey.js`).
- **Numéros d’urgence** (`#/urgences`): 19, 177, 112, 15, 141, 8350 and 2511. Each one shows what it is for, where it works, its hours (only when a source states them, with the source quality) and a link to its source. All numbers are click-to-call. The app never contacts emergency services itself.
- **Parler à l’assistante** (`#/parler`): a chatbot that understands Darija (Arabic script *and* Latin letters such as "3", "7", "9"), French and English, and answers in the language of each message.
  - **Private mode (default)** runs entirely in the browser (`src/lib/chat/`), offline too. It uses a curated knowledge base of 30+ topics. Danger and suicide signals always come first, with call buttons. It says it is a program, not a psychologist, lawyer or emergency service.
  - **AI mode (optional)** is shown only when `AI_API_KEY` is set. Its consent panel explains that the next send can include recent turns composed in local mode, and that the conversation can be cleared first. Phone numbers, e-mails, links, coordinates and ID numbers are masked in the browser and on the server before relaying to the external provider. Replies are visibly labelled by source. The local program, external AI, and asynchronous human inbox are different services.
  - **Retrieval (RAG)** (`src/lib/chat/retrieve.js`): for each question the server picks the matching verified passages, their sources, the organisations of the city she mentions and the verified, active experts of the right kind (lawyer, psychologist, doctor, cyber, association…). The model only gets this context, and the app shows the same items under the answer as real links, so names, numbers and references never come from the model.

### Understanding and rights
- **Les formes de violence** (`#/formes`): seven illustrated, independently readable guides. Each card names the category in Arabic and French; the explanation follows the selected reading language (Darija, Standard Arabic, French or English). The guides link to existing support and source pages. Their categories are educational: they do not change the legal classification, self-check, reporting categories or API. Illustrations are local and included in the opt-in offline copy.
- **Comprendre**: a private 10-question self-check, the cycle of violence, coercive control and common myths.
- **Évaluer le danger**: an indicative self-assessment of 13 questions on the risk factors studied by Campbell et al. (2003) and Glass et al. (2008) (`src/lib/risk.js`, tested). An emergency banner appears as soon as a critical warning sign is answered. Help links are always available, whatever the result. A "no" to everything is not presented as "low risk". Answers are never stored.
- **Mes droits**: law 103-13 in plain language. Law 103-13, articles 447-1 to 447-3 and articles 503-1-1 / 503-1-2 are set out separately, with the penalties, and the page explains that only the Bulletin officiel text is authoritative.

### Protecting oneself
- **Plan de sécurité** (`#/plan`): a personal plan (trusted people by nickname, code word, safe places, emergency plan, children, notes) plus the checklist and a guide to preparing documents. The personal plan is in memory by default; she can save it on the device, **encrypted** with its own passphrase (same AES-256-GCM / PBKDF2 scheme as the journal, separate store `jl.planvault`, auto-lock after 5 idle minutes). The phone items warn that changing passwords or location sharing can alert the abuser, and the page explains what deleting cannot erase.
- **Mes démarches** (`#/demarches`, optional tasks, custom tasks, reset) and **Contacts de confiance** (`#/contacts`) stay in memory unless the user turns on "keep on this phone" (`src/lib/useLocalState.js`).
- **Contacts de confiance**: up to 5 contacts stored by alias, a message (templates or custom) and a code word. It opens SMS or WhatsApp with the message ready. Nothing is ever sent automatically, and the page says that opening an app does not guarantee delivery. Location is added only after an explicit confirmation dialog. The single SOS contact from earlier versions is imported once.
- **Alerter**: the "Signal for Help" gesture and code-word advice.
- **Mon journal**: an encrypted incident log. AES-256-GCM via Web Crypto, with the key derived from a passphrase by PBKDF2-SHA-256 (310,000 iterations). The key is non-extractable and never stored, and every save uses a fresh 96-bit nonce. It locks after 5 idle minutes and must be unlocked again with the passphrase. The page explains what encryption cannot protect against (spyware, keyloggers, someone looking at the screen).
- **Sécurité numérique**: stalkerware signs, phone and account checklists, what to do about sextortion, and E-Blagh. A "my situation" selector (he has my phone, knows my passwords, always knows where I am, threatens photos, fake account, I am leaving) opens the relevant guides first: phone surveillance, location sharing, suspicious apps, passwords, social media, fake accounts and blackmail, intimate photos, protecting accounts. Each guide says when a step can alert the abuser. The app never changes a setting itself.
- **Formations vidéo** (`#/formations`, `src/pages/hub/Trainings.jsx`): short videos by verified experts (securing a phone, spotting a spy app, protecting accounts, blackmail), filterable by type of violence. Experts publish them from `#/espace-pro` as a contribution of type *Formation vidéo* with a YouTube link and a required summary; only the 11-character video id is stored (`youtubeId` in `src/lib/hub.js`), and each video goes through the same moderation as other contributions. The player is click-to-load: nothing is requested from YouTube until she presses play, then it uses `youtube-nocookie.com` and sends only the site origin as referrer (YouTube refuses embeds without one). The page explains this before any video is played. `npm run seed:demo` adds three published videos and one pending video as a simulation.
- **Effacer les données locales de cette application** (`#/traces`): lists and deletes everything the app stored, including the offline copy. It explains what this cannot delete (browser history, synced accounts, operator or Wi-Fi logs, screenshots, keyboards, spyware), how Quick Exit works, gives per-browser history guides, and has the opt-in offline mode.

### Getting help
- **Trouver de l’aide**: a directory of listening centres, women’s associations, shelters, psychological and legal help, and the public hospital units, searchable by name, region or city and filterable by type of help, with distance sorting computed on the device. Each entry shows its services, address (only when a source gives it), opening hours (only when read on the organisation’s own page), its source, the month it was checked and a status: *verified* (own site or official source), *directory* (EFI 2025 / NOMORE directories, not confirmed by phone) or *review* (sources disagree: call to confirm). Entries with contradictory or stale data were left out. "Directions" opens the phone’s own maps app (`geo:` link) after a privacy warning. The map (`src/components/HelpMap.jsx`) shows one marker per region, drawn in the app from a Natural Earth outline (public domain, `src/data/morocco-map.js`): no tiles and no external request. Add services in `src/data/resources.js` (the tests check source, status, date, phone format and translations).
- **Écrire à une professionnelle** (`#/ecrire`, `src/pages/Messages.jsx`): private messages to a verified organisation or expert who has switched messages on, closed by default (see "Messaging"). No account: after the warnings and a consent box, she gets a 16-character code, shown once, which is the only way back to the conversation. Danger words show 19, 177 and 8350 at once, and "under 18" words show 2511. Her code and the conversation stay in memory only, close after 5 idle minutes, and she can delete everything.
- **Santé** (`#/sante`): when to go to the emergency room, what to do after physical or sexual violence, HIV PEP (72 h) and emergency contraception (up to 120 h) according to WHO, care that is still useful after 72 hours (injuries, STI testing, vaccines, certificate, psychological support), the medical examination and certificate, and the 103 hospital units (Ministry of Health, 2022). No diagnosis, no medicine names, no self-treatment.
- **Après une agression sexuelle**: the links to the guide encourage seeking care promptly and explicitly say care is still available after 72 hours. The timeline distinguishes time-sensitive treatments from later care; the guide also covers evidence and hospital visits.
- **J’ai moins de 18 ans** (`#/mineures`): age-appropriate text, trusted adults, 2511, what to do when the aggressor is in the family, and child-protection services. It has no questionnaire, no free text and no link to testimonies.
- **Aider une proche**: listening, believing, phrases to use and to avoid (French + Darija in Arabic and Latin script), respecting her decisions, not confronting the aggressor, finding professional help, and the case of minors.

### Care
- **Respirer**, and **Témoignages**, which is **closed by default** (see below).

### Everywhere
- **Sortir** floats on every screen. Esc twice works on a keyboard. It opens `/neutre.html`, a local neutral recipe page (no third party). In-app links replace the history entry, so Back does not walk through the pages read. The address still appears in browser history, and the app says so.
- **Read aloud** starts only on request. On `#/explorer`, each section has its own labelled control, so listening to the directory does not read the rest of the guide. Switching sections, leaving the page or changing reading language stops the previous reading. The browser uses an installed, local voice for the selected language and explains if none is available; the Android WebView uses the app’s speech bridge.
- An offline indicator and a safe update prompt (a new version waits until the user accepts it).
- Night mode, discreet mode, full RTL, reduced-motion support, and text that scales with browser settings.

## Design

- **Open Threshold**: see the [design philosophy](./DESIGN.md) and [original visual study](./Open-Threshold.png). [Shared tokens](./src/lib/design-tokens.css) define ivory and forest reading surfaces, meaningful status colours, field borders, focus, type and spacing for both public and partner screens.
- **Mark and landing**: two open wing contours; an original architectural landscape appears after the actions on small screens. Urgent pages put numbered call links before the introduction, without a photograph or entrance animation.
- **Illustrations** (`src/components/Illustration.jsx`): one hand-drawn line set (tea glasses, arched door, lantern, map, letters, rosette, phone, care, kite, book), drawn in the app and coloured by the theme. Emergency and directory pages have none, so nothing distracts from the actions.
- **Photos** are self-hosted WebP from Wikimedia Commons, credited on `#/sources`. No people, and nothing showing violence.
- **Access**: locally bundled fonts, RTL typesetting, reduced motion, a keyboard skip link and a quick exit. Automated accessibility checks cover representative routes; they do not replace testing with readers and assistive technology.

## Sources and verification

`src/data/credits.js` lists every source with its organisation, URL, publication date (when known), language, verification date and status:
- `verified`: official or primary page opened and checked;
- `secondary`: press, NGO, law firm or translation;
- `review`: official page that could not be opened automatically.

Every sensitive statement (`CLAIMS`) points to its sources, and `#/sources` displays them. Never add a source, URL or date without opening it.

Known gaps: hours for 8350 and 2511 and the coverage of 141 come from secondary sources. The French and Arabic texts of the Penal Code articles come from a translation (MRA 2018), because the SGG pages could not be opened. Whether the medico-legal certificate is free could not be confirmed, so the app does not claim it.

## Testimonies

Closed by default: `GET /api/stories` returns nothing, and `POST` returns 503. Set `STORIES_OPEN=1` only when trained moderators are available. When open:
- explicit consent is required (server-enforced);
- the server generates a private 12-character tracking code (three groups of four) when it accepts a story. The receipt shows the code and initial status; **See status** checks again using the same code without asking the author to type it. After leaving the receipt, the author needs the complete code to check, edit or withdraw. Case, spaces and hyphens do not matter. Existing 16-character codes still work in full; they are not shortened. Only the hash is stored, and all three lookups share a per-visitor rate limit. Tracking and withdrawal remain available even if new submissions are closed;
- **Lost story code:** on the receipt or after entering a valid tracking code, the author can opt in to nine random recovery words. Keep them separately: anyone with them can replace the code. No personal questions, email or identifiable details are collected. “I’ve lost my tracking code” asks for the words in order, ignoring case, accents and extra whitespace. It shows a proposed replacement to save **before** activating it. Until confirmation the existing code still works; confirmation consumes the words and invalidates the old code. Requesting another candidate supersedes the earlier candidate. With a valid code the author can replace or disable the words. Without either credential there is no recovery. Only hashes are persisted; neither codes nor words appear in URLs, public/moderator views, logs or browser storage. An explicit copy action uses the device clipboard. Recovery shares the tracking attempt limit, also works when new submissions are closed, and does not apply to private messages;
- only the day is stored (no time, IP or metadata);
- identifiers are masked automatically;
- moderators can edit the text, and **must tick three checks** (consent, identity removed, metadata removed) before publishing (server-enforced);
- rejected texts are deleted;
- there are no comments and no messaging.

## Messaging

Closed by default: without `MESSAGES_KEY`, every `/api/messages` call returns 503 and `#/ecrire` offers the hotlines, the assistant and the directory instead. Set the key only once organisations and experts have agreed in writing to answer, and the processing is authorised by the CNDP (sensitive data, law 09-08). When open (`server/messages.js`, tests in `server/messages.test.js`):
- verified organisations (centres, associations, hospital units) answer from the partner portal once an owner or manager switches messages on; every member can answer. Verified experts answer from `#/espace-pro` once they switch them on. Companies never receive messages. Switched off, current conversations go on but no new one can start;
- she has no account: a random 80-bit code is shown once and only its hash is stored. Failed codes are counted per visitor (salted hash, in memory); after 30 in an hour every attempt is refused, right code included, so a guess can never be confirmed. New conversations are also capped per recipient (50 a day) and overall (500 a day), whatever the sender's address. Behind a proxy (`TRUST_PROXY=1`) the visitor is the first `X-Forwarded-For` address: make the proxy overwrite that header, or per-visitor limits can be bypassed;
- texts are encrypted at rest with AES-256-GCM (a fresh nonce per message, bound to its conversation). Her phone numbers, e-mails, links, coordinates and ID numbers are masked by the server. No IP is stored;
- a conversation is deleted 7 days after its last message (`MESSAGE_RETENTION_DAYS` in `src/lib/messaging.js`), or at once when she deletes it. Both also work while messaging is closed;
- only the recipient can read it in the app: no route gives the platform admin access, and the admin's activity view leaves conversations out. Whoever controls the server, its data folder and `MESSAGES_KEY` could still read them, so keep the key in a secret store, away from the data and from the people who run the platform; only end-to-end encryption would remove that trust;
- danger (or self-harm) and "under 18" signals in her messages, found by the same detection as the private assistant, are flagged to the professional with the numbers to give;
- the organisation's activity log keeps the case reference (`M-XXXX-XXXX`) of replies and closings, never the text. Experts' message actions are not logged;
- experts' sessions end after 15 idle minutes, like the partner portal's, but experts have no two-factor authentication yet: add it before letting experts receive messages;
- there are no notifications, which someone holding her phone could see: she comes back to the page and types her code;
- keep `MESSAGES_KEY` secret and backed up. Without it the texts cannot be read; with a new key, current conversations become unreadable (nothing is changed, she is told and can delete them) until they expire.

`npm run seed:demo` switches messages on for two demo experts and two demo organisations.

## Partner portal

A separate site, `../jnahat-pro`, for listening and shelter centres, associations, hospital care units and companies. It covers login with 2FA, the organisation profile, availability, referrals between partners, women's messages, content publishing, the team, statistics and admin verification. It uses this API (`server/partners.js`, `/api/partners/*`, tests in `server/partners.test.js`). Verified partners appear under "Trouver de l’aide" (`src/components/PartnerDirectory.jsx`), never with a shelter address or availability. Their content goes through the same moderation as experts' content. Design choices and retention rules are in `../jnahat-pro/README.md`.

## Privacy and security

- No account, no cookies, no tracking by default, no third-party fonts or images, no external requests (checked by the e2e tests). The only exception is a training video, and only after she presses play (`#/formations`).
- **Impact indicators** (`#/impact`, `server/impact.js`): published answers, verified experts and directory entries by verification status are computed from existing data. Usage counters are **opt-in** (`jl.impact` on the device): when on, the browser sends a single event name (`awareness`, `directory`, `call`, `referral`, or a one-tap feedback) and the server adds 1 to that day’s total. No IP, identifier, cookie, page address, number called or time of day is stored; totals are kept at most 400 days.
- Production headers: strict CSP (`default-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`, `frame-src` limited to `https://www.youtube-nocookie.com` for the video player…), `Referrer-Policy: no-referrer`, `X-Frame-Options`, `nosniff`, CORP/COOP, and a restrictive `Permissions-Policy`.
- IP addresses are never written to disk. Rate limiting uses salted hashes kept in memory.
- Messaging, when open, is the only place where something she writes is kept on the server: encrypted, readable only by the recipient, deleted 7 days after the last message (see "Messaging").
- Nothing is written to `localStorage` by default (not even the language or theme defaults). Opt-in storage can be deleted in one step.
- AI keys are read only by the server. The test build checks that no key reaches `dist/`.
- The service worker is opt-in, never caches `/api/`, and is generated at build time with a versioned precache (`vite.config.js` → `src/sw.js`).

## Run

```bash
npm install
npm run dev                  # front + API on http://localhost:5173
npm run seed:demo            # fictional demo data (badged "demo"); --clear removes it
npm test                     # unit tests (node:test)
npm run lint
npm run build && npm start   # production server on http://localhost:4173

# End-to-end tests (desktop + mobile, production build, real CSP):
npx playwright install chromium        # once, or reuse an installed browser:
PW_CHANNEL=msedge npm run test:e2e     # PowerShell: $env:PW_CHANNEL='msedge'; npm run test:e2e
```

Configuration lives in `.env.local` (see `.env.example`):
- `ADMIN_TOKEN` enables moderation at `#/moderation`.
- `STORIES_OPEN=1` opens testimonies.
- `AI_API_KEY` (+ `AI_BASE_URL`, `AI_MODEL`) enables the chatbot's AI mode.
- `MESSAGES_KEY` (32 random bytes, hexadecimal or base64) opens messaging and encrypts the texts.

In production, serve over HTTPS (required for the journal encryption and offline mode) and set `TRUST_PROXY=1` behind a reverse proxy.

Dev-only dependencies `@playwright/test` and `axe-core` are used for the end-to-end and accessibility tests. They add nothing to the production bundle.

## Before publishing

- Have the health, legal and emergency content, and **all translations** (Arabic, Darija, English), reviewed by professionals (doctor, lawyer, association) and native speakers.
- Call every number again, and confirm the hours of 8350 and 2511 with UNFM and ONDE.
- Call every directory entry marked `directory` or `review` (`src/data/resources.js`), then mark it `verified` with the date. Known contradictions: UAF Annajda Rabat (05 37 70 09 64 vs 05 37 72 72 22), ADFM, the Ministry’s central unit (number only on NOMORE). Ask the Ministry of Health for the list of the 103 hospital units before listing them individually.
- Have a doctor review the medical texts added for care after 72 hours and STI testing, and the digital-safety guides reviewed by a specialist.
- Re-check the sources marked `review` and `secondary` against the official texts (Bulletin officiel, ministries).
- No official partnership exists with any organisation cited. Do not claim one without a written agreement.
- Before setting `MESSAGES_KEY`: written agreements with every organisation and expert who will answer (hours, response time, supervision, what to do for a woman in danger or a minor), CNDP authorisation, a DPIA and a penetration test, two-factor authentication for experts, a proxy that overwrites `X-Forwarded-For`, and the key kept in a secret store with a safe backup.
