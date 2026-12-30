# Örtü — Chrome and Firefox extension

**English** · [Türkçe](README.tr.md)

Masks the personal data you type and paste into AI chat sites **before it leaves
your browser**. All analysis runs locally inside the page: **no network
requests**, nothing goes to any server.

![Örtü send check](docs/panel-tr.png)

When you hit send, the send stops and you see what was found and exactly what
text will reach the AI. You can untick any item individually.

**[Download the latest release](https://github.com/mecrugu/ortu-chrome/releases/latest)**

**Documents too:** drop a Word, PDF or text file on the extension's **Mask a document**
page, download the masked copy and upload it to any AI. Turn the answer back into
the real names on the same page. If you use the Claude desktop app,
[Örtü Belge](belge/README.md#english) does the same without leaving the chat.

- **Three languages** — interface and detection in Turkish, English and Spanish.
  Switchable at runtime, not tied to the browser locale.
- **24 data types** — national ID, IBAN, card, phone, email, passport, licence
  plate, Spanish DNI/NIE, UK NIN, US SSN (all checksum-validated); plus person,
  organisation, address, place, health data, case number.
- **Reversible** — one click turns tokens like `[PERSON_1]` in the reply back into
  the real values. The token map lives in memory only and is cleared when the
  browser closes.
- **Optional compliance scanning** — 31 rules for the GDPR and the EU AI Act.
  Off by default.
- **302 automated tests** — unit, DOM, invariant and fuzz suites, plus
  end-to-end runs against real ProseMirror, Lexical and Quill editors.

> **Status:** v1.3.0. Not on the Chrome Web Store or addons.mozilla.org yet, so it is
> installed by hand. Read **Known limits** below before trusting it: detection is rule-
> and dictionary-based and does not guarantee that every piece of personal data
> is caught.
>
> Privacy policy: <https://mecrugu.github.io/ortu-chrome/> (TR / EN / ES)

This repository was built from scratch, taking the architecture of
[perde-chrome](https://github.com/ersancetin/perde-chrome) as a reference. The
code, engine and dictionaries are this repository's own; what is shared is the
approach: two protection points, a pure decision layer and a closed shadow DOM.

## Two protection points

There are two moments at which data can leave. Each is configured separately, and
the first sentence in the popup tells you which one is active on this site.

### 1. Send protection (the important one)

When you press `Enter` or click the send button, the send stops and a card is laid
over your message:

```
 4 items will be masked, 1 stays open.          Show real text   List   ✕

 My client [PERSON_1] (ID [TURKISH_ID_1]) lives at [ADDRESS_1].
 IBAN [IBAN_1], phone 0532 123 45 67

 Click a word to open or mask it.
 Örtü can miss things, so read it too.
                               Settings   Send as is   Mask and send
```

The data above is fictional.

The text on the card is exactly what reaches the AI. Every word that was found is a
button: hover and the cover lifts to show the real value underneath, click and that
value is opened or masked again. A masked word has a blue stitch along its lower edge;
a word that will go out as it is turns yellow and has no stitch. **List** shows the
same values one per line and opens by itself for long texts. The card follows the
site's light or dark appearance.

**Why the moment of sending?** Text you type by hand passes through here and
only here, and this is the instant the data actually leaves. The alternative was
rewriting the text as you type; that moves the caret and corrupts the state of
editors like ProseMirror and Lexical. Stopping at send is both safer (nothing
leaves unchecked) and less intrusive (typing is never interrupted).

| Mode | Behaviour |
| --- | --- |
| **Ask first** *(default)* | The send stops; you confirm on the card. Safest. |
| **Automatic** | Masks and sends without asking, with a brief notice. |
| **Off** | Sending is not touched. |

The **Settings** button on the card opens the masking style **within the card**;
changes appear in the text immediately. You never leave the page.

### 2. Paste protection

The `paste` event is caught and the clipboard text is analysed **before it
enters the page**. If there is personal data the paste stops and the same card
opens. Modes: **Ask first** (default) · **Silent** (masks without asking, offers
undo) · **Off**.

### Also

- **Badge while typing.** Scans what you type in the background (600 ms debounce)
  and shows a badge on the edge of the field, like `3 items: Person, Turkish ID`. It never
  touches the text. Click it to open the card.
- **Context menu.** Right-click a field for *Örtü: mask this field*, or selected
  text for *Örtü: decode tokens*. The same actions are on `Alt`+`Shift`+`M` and
  `Alt`+`Shift`+`D`.
- **Decoding the reply.** The default style produces reversible tokens
  (`[PERSON_1]`). Select the AI's reply and press `Alt`+`Shift`+`D` to get the real
  values back. No data leaves, and the reply stays readable. Numbering carries on
  across messages, so two different people never share a token in one session.
- **The "Try it" box.** Type text in the popup (or hit *Fill in sample text*). It
  shows what is caught under your current settings, the masked version, and what
  a wider scope would add. This is where "why didn't it mask that?" gets answered.
- **When protection is off.** If Örtü is switched off for the site you are on,
  a muted badge says so once per page — `Örtü is off on this site · turn on` —
  and clicking it turns protection back on. Silence should mean "nothing was
  found", never "nobody looked".
- **First run.** A four-step walkthrough on install: language, scope, a live try,
  and where everything lives. It opens only on a fresh install.

## Install

### Chrome, Edge and other Chromium browsers

With the ready-made package:

1. Download `ortu-1.3.0.zip` from the [latest release](https://github.com/mecrugu/ortu-chrome/releases/latest) and unzip it.
2. Open `chrome://extensions` in Chrome and turn on **Developer mode** (top right).
3. Choose **Load unpacked** and pick the unzipped folder. Keep the folder: Chrome
   runs the extension from there.

From source:

```
git clone https://github.com/mecrugu/ortu-chrome.git
cd ortu-chrome
npm test          # 242 tests across five suites, no dependencies
```

In Chrome: `chrome://extensions` → turn on **Developer mode** → **Load unpacked**
→ pick this folder. There is no build step; `engine/` and `icons/` ship in the
repository.

### Firefox (142 or later)

Firefox only keeps add-ons that Mozilla has signed. Until Örtü is approved on
addons.mozilla.org, it can be tried temporarily:

1. Download `ortu-firefox-1.3.0.zip` from the [latest release](https://github.com/mecrugu/ortu-chrome/releases/latest).
2. Open `about:debugging#/runtime/this-firefox` and choose **Load Temporary Add-on**.
3. Pick the zip file. Firefox removes it when it closes.

In Firefox you can switch off an extension's access to any site. If that happens on a
supported site, the popup says that nothing is being checked there and offers to turn
access back on.

### Private windows

Browsers keep extensions out of private windows until you allow them: in Firefox under
`about:addons` → Örtü → **Run in Private Windows**, in Chrome under
`chrome://extensions` → Örtü → **Details** → **Allow in Incognito**. Örtü writes
nothing from a private window to disk: no audit log, no counter. The token map of private
windows is kept apart in memory and is deleted when the last one closes.

### Tor Browser

There is no Tor version, and installing Örtü in Tor Browser is not recommended. The Tor
Project advises against adding extensions, because they can make you easier to tell apart
from other users. Mask the text on Örtü's document page in your normal browser and paste
only the masked text into Tor Browser.

### Building the packages

To regenerate the icons: `npm run icons` (no dependencies; the PNGs are encoded
by hand).

`npm run package` produces `ortu-<version>.zip` for Chrome and
`ortu-firefox-<version>.zip` for Firefox. The code is the same; only the manifest differs,
and it is generated from Chrome's. Each has just the files the extension needs: 41 files,
~710 KB (mostly the PDF reader).
Tests, tooling, changelogs and `docs/` stay out.

## Settings

| Setting | Options | Default |
| --- | --- | --- |
| **Language** | Türkçe · English · Español | browser locale |
| **On send** | Ask first · Automatic · Off | Ask first |
| **On paste** | Ask first · Silent · Off | Ask first |
| **Scope** | Narrow · Balanced · Everything | Balanced |
| **Masking style** | `[PERSON_1]` · `<Person>` · `****` | `[PERSON_1]` |
| **Warn while typing** | on / off | on |
| **GDPR scan** | on / off | off |
| **EU AI Act scan** | on / off | off |
| **Audit log** | on / off | off |
| **Site** | can be toggled per site | all on |

### Scope profiles

Scope is **increasing**: `narrow ⊂ balanced ⊂ everything`. A test enforces that
containment. A profile's name has to describe its scope honestly; in a privacy
tool a name must not make the protection look wider than it is, which is why the
narrowest profile is called "Narrow" and not "Safe".

- **Narrow** — only identifiers recognisable by their format: national ID, tax
  number, passport, phone, email, IBAN, card, plate, IP, MAC, DNI/NIE, NIN, SSN.
  **Names, addresses and organisations are not masked.**
- **Balanced** *(default)* — everything in Narrow, plus personal names,
  organisations, places, addresses, health data and case numbers.
- **Everything** — all of it, including links, dates, amounts, occupation and
  age. The widest option, and the one with the most false alarms.

Two groups the balanced profile leaves out: `URL`/`TARIH` (they fire constantly
in ordinary text and point at nobody on their own) and the weak attributes
`YAS`/`MESLEK`/`TUTAR`.

## Compliance scanning (optional)

Two modules, **both off by default**, each running entirely on your device:

- **GDPR** — classifies what was found as a direct or indirect identifier
  (Art. 4(1)), flags special categories (Art. 9(1)) and criminal data (Art. 10),
  and names the transfer basis for the provider you are sending to (Chapter V,
  EU–US Data Privacy Framework adequacy, Art. 46 safeguards). For Art. 9 it also
  reads plain sentences ("Daniel has diabetes", "es delegada sindical"), but only
  when the text is about a particular person; "What is diabetes?" raises nothing.
- **EU AI Act** — every prohibited practice in Art. 5(1), including the two
  added by Regulation (EU) 2026/1744 in December 2026, 10 high-risk areas
  (Annex III), 3 transparency duties (Art. 50) and deployer obligations
  (Art. 26). 31 rules in total, matched through 494 cues across the three
  languages. For a prohibited practice the card will not offer a filled
  "continue" button.

The assessments these produce are automated signals. **They are not legal
opinions**, they are no substitute for legal advice, and they guarantee
compliance with nothing.

There is also an **audit log**, off by default, for organisational use. It
records the time, the site, the provider, the kind of action, the *types and
counts* of data found, and article numbers. Your text and the detected values
are never written to it, and a test enforces that.

## Where it works

`chatgpt.com`, `chat.openai.com`, `claude.ai`, `gemini.google.com`,
`aistudio.google.com`, `copilot.microsoft.com`, `perplexity.ai`, `grok.com`,
`chat.mistral.ai`, `chat.deepseek.com`, `huggingface.co/chat`.

`<all_urls>` is deliberately not requested, and a test enforces that. The reason
isn't only store review: masking what you type into your own bank is pointless,
because that data is going where it belongs. The extension's thesis is narrower —
protect data as it moves to a **third-party AI**.

To add another site, permission is requested at that moment and the content
script is registered dynamically for that origin (`chrome.storage.local` →
`extraSites`). The same place in the popup removes the site again and hands the
permission back.

## Privacy

- All analysis runs locally. **No network requests** — a test checks that Örtü's
  own files contain no `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource` or
  `sendBeacon` call. Outgoing connections from the extension's pages are also
  blocked with `connect-src 'none'`, which the browser enforces.
- The only third-party code is `vendor/pdfjs/`, for reading PDFs (Mozilla pdf.js
  5.4.624, Apache-2.0, unmodified). It loads on the document page only. Two
  typefaces, Atkinson Hyperlegible Next and Source Serif 4 (SIL OFL 1.1), are
  bundled as Latin subsets; no font is downloaded and no file is exposed to the
  sites you visit.
- The token-to-value map lives in `chrome.storage.session`: **memory only**,
  never written to disk, cleared when the browser closes, and clearable from the
  popup. Private windows have their own map, deleted when the last one closes, and
  leave nothing in persistent storage.
- Persistent storage (`chrome.storage.local`) holds only `settings`,
  `maskedTotal`, `extraSites` and the opt-in `auditLog`. A test checks no other
  key is written. The counter holds only *how many values were masked*; no
  content is kept.
- Password fields (`input[type=password]`) are never touched.
- The panel lives in a **closed** shadow root (`mode: 'closed'`). Content scripts
  run in an isolated world, so the page cannot hijack `attachShadow`; the closed
  root genuinely stops the page from reading the personal data shown in the panel.
- No source file writes to the console — the console is the easiest place for
  personal data to leak, and a test checks this too.
- **One exception:** copying decoded text to the clipboard. You ask for it and it
  is necessary, but the clipboard is open to other applications; take care on a
  shared computer.

Full policy, in three languages: <https://mecrugu.github.io/ortu-chrome/>

## Known limits

- **Detection can be incomplete.** The engine is rule- and dictionary-based and
  uses no AI. We measured it on 110 names from eleven communities, written
  without looking at the lists: 98% were caught next to words that point to a
  person ("the tenant, …", "I spoke with …"), 77% in a sentence with no such clue.
  The ones it missed were added afterwards, but others like them will still slip
  through, and **an identifier that slips through still leaks**. Read the text on
  the card yourself. This warning is shown on the card too.
- **Masking is not anonymisation.** Tokenisation is pseudonymisation under the
  GDPR (Art. 4(5), Recital 26), so the output can still be personal data. Even
  with names masked, the facts themselves can make a person identifiable. This
  tool guarantees compliance with no regulation.
- **It does not remove professional duties.** For anyone bound by professional
  secrecy, using Örtü does not make sending client data to a third-party AI
  service lawful. That assessment remains yours.
- **Events are caught on `window` in the capture phase; the content script loads
  at `document_start`.** Editors like ChatGPT's catch Enter on `window` in the
  capture phase and call `stopImmediatePropagation`; a listener on `document`
  never gets its turn and the message goes out unmasked. Order within the same
  target and phase follows registration order, so we have to register before the
  page's own script.
- **Send protection covers Enter and the send buttons it recognises.** Button
  matching looks at `data-testid`, `aria-label` and `type=submit` patterns, and
  leaves buttons it doesn't recognise alone. If a site changes its interface that
  path can be missed, which is why the Enter path is primary.
- **If the send can't be re-triggered the message isn't lost.** The masked text
  waits in the field and a "press Enter to send" notice appears. Analysis runs
  *before* `preventDefault`: if the text is clean or the engine throws, the send
  is never interrupted. We don't hold your message hostage.
- **Rich text is lost.** Pastes are rewritten as `text/plain`, so formatting
  drops.
- **Writing into the field is verified; it does not fail silently.** In rich
  editors it tries `insertHTML`, then `insertText`, then the native setter for
  plain fields, reading the field back after each attempt. If none takes, the
  send **does not start** and the user is told. This was added after the silent
  leak found in Lexical in v0.4.1: `execCommand('insertText')` drops text
  containing spaces in Lexical — the command returns `true` while the DOM never
  changes.
- **Drag and drop is not caught.** Only `paste` is checked, not `drop`.
- **Top frame only.** `all_frames: false`, so editors inside iframes are out of
  scope.
- **Files you attach to a chat are not stopped.** Örtü does not touch a document
  uploaded directly to a site. Mask it on the document page first, then upload the
  masked copy.
- **The document page does not keep formatting.** It takes the text and writes a
  plain Word file. It cannot read scanned PDFs or images inside documents.
- **There are real-editor tests, not real-site tests.** `tools/editor-test.js`
  stands up real ProseMirror, Lexical and Quill instances, runs the extension inside
  them, and measures the editor's **internal model** rather than its DOM. But
  these are not the sites themselves: when ChatGPT or Claude changes its
  interface, send-button matching can still drift. The Enter path is primary, so
  protection continues in that case.

## Architecture

```
manifest.json            MV3, fixed allowlist of AI sites
engine/dictionaries.js   Name, city, organisation, address and health dictionaries
engine/patterns.js       Format-recognisable data + checksum validators
engine/detect.js         Combines the two layers, resolves overlaps
engine/tokenize.js       Token generation and decoding
engine/compliance.js     GDPR and EU AI Act rules (pure, no DOM)
src/i18n.js              Every user-visible string, in three languages
src/policy.js            Pure decision logic: profiles, modes, migration, masking
src/ui.js                Panel, badge, toast — isolated in a closed shadow DOM
src/content.js           Send protection, paste protection, typing badge
src/dil.css              Shared colours, type and word styles for the pages
src/sans.woff2, yazi.js  Interface typeface (yazi.js is generated from the file)
src/serif.woff2          Document typeface
src/tablet.svg, zarf.svg Drawings after the tablets in clay envelopes from Kültepe
src/background.js        Background (service worker / event page): token map, menus, shortcuts, audit log
src/popup.html/.js       Settings and the "Try it" box
src/welcome.html/.js     First-run walkthrough
src/belge.html/.js       Page for masking documents and restoring answers
src/belge-ekran.js       Document approval screen (shared with Örtü Belge)
engine/belge-*.js        Document reading, document-wide masking, Word output (shared)
vendor/pdfjs/            PDF reader (Mozilla pdf.js)
belge/                   Örtü Belge: the Claude desktop connector
tools/make-icons.js      Dependency-free PNG icon generator
tools/package.js         Chrome and Firefox zip builder
```

The boundary between the layers is deliberate: `policy.js`, `engine/` and
`i18n.js` never touch the DOM or the `chrome.*` APIs. That is why they load
directly in node and get tested there, and it is the most heavily tested part of
the extension.

### Why is the engine in this repository?

`engine/` belongs to this repository and is committed: `git clone` is enough,
there is no build step. To grow the engine you add entries to the sets in
`dictionaries.js`; the logic in `detect.js` stays the same.

## Tests

```
npm test              # 242 tests across five suites, no dependencies
npm i -D jsdom
npm run test:dom      # 60 DOM tests
```

**Unit tests** (`test.js`) — checksum validators (national ID, IBAN, Luhn, tax
number), detection behaviour, the index invariant, overlap resolution, token
round-trip, profile containment, settings migration, masking styles, manifest ↔
file integrity, and the privacy checks (no network calls, no console output, no
personal data in persistent storage, panel in a closed shadow root).

**Compliance tests** (`test-compliance.js`) — the 31 GDPR and AI Act rules, cue
matching across three languages, and the invariant that the audit record
contains no real values.

**Language tests** (`test-lang.js`) — Spanish and English detection: names,
places, organisations, addresses, DNI/NIE, NIN, SSN, and a false-positive sweep
over benign prompts in all three languages.

**Name tests** (`test-adlar.js`) — names from eleven communities, measured
separately so that an average can't hide a gap; the ways a name can be written
(initials, hyphens, particles, surname first, surname alone later on); and titles,
places and organisations that must not be taken for people.

**Invariant tests** (`test-invariants.js`) — rules that must hold for *any*
text, not for particular examples: no masked value may remain in the text,
mask → decode must return the original exactly, every finding's value must match
its own indices, and masking twice must change nothing. Alongside a hand-written
corpus there is a generator that combines fragments at random, 2500 texts per
run with a fixed seed. It is what found two leaks in v0.4.2.

**DOM tests** (`tools/dom-test.js`, needs jsdom) — every path through send
protection, the liveness of the outgoing-text preview, paste protection,
contenteditable, password fields, in-panel style changes, Esc, the typing badge,
token decoding, and a separate **leak check**: five real values are each searched
for in the outgoing text, the preview, the DOM the page can read, persistent
storage and the console.

**Browser harnesses** (need Playwright) — `tools/modes-test.js` drives every
mode and every decision by keyboard inside the three editors;
`tools/document-test.js` uses the document page end to end in three languages;
`tools/editor-test.js` runs the
extension inside real ProseMirror, Lexical and Quill editors; `tools/welcome-test.js`
walks the first-run flow and checks it does not reopen on reinstall.

## Documents in the Claude desktop app

[Örtü Belge](belge/README.md#english) is a separate local connector that masks
Word, PDF and text files before Claude sees them. Trial version, not part of the
extension package; download it from the [latest release](https://github.com/mecrugu/ortu-chrome/releases/latest).

## Licence

MIT, see [LICENSE](LICENSE).
