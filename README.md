# Iris — a crew of cursors that designs

<p align="center">
  <a href="docs/media/iris-templates-demo.mp4"><img src="docs/media/iris-templates-demo-poster.jpg" alt="Iris studio mid-build: a crew of named cursors building the three Asterpay pages" width="860"></a>
</p>

**[▶ Watch the legacy template demo (0:57)](docs/media/iris-templates-demo.mp4).** Pick a template, watch the crew build a matching three-page site, then type a name and Iris builds a random template under it. Narrated with ElevenLabs.

**[▶ Watch the original voice demo (1:21)](docs/media/iris-demo.mp4).** Ask Iris out loud for a page from your design vault. The ElevenLabs voice agent answers, and a crew of 100 cursors rebuilds the page as editable layers in Figma. The narration, sound effects and music are ElevenLabs, and the user's lines in the video are spoken by an ElevenLabs voice.

<p align="center">
  <img src="docs/media/iris-crew-build.gif" alt="A crew of named cursors building the Payments template: the home page, an Accounts page and a Contact page in one palette" width="100%">
</p>

*Picking **Payments platform**: the crew drags out three frames, fills and types every layer, and finishes a matching three-page site in about ten seconds.*

## Templates

The Figma plugin opens in **Original** mode. Choose a device target and one to three semantic pages. It makes new editable frames from the brief and separate vault traits rather than placing a reference screenshot. The **Vault website** workflow remains available for intentional reuse; its 14 vault designs produce a matching site. See [original Figma builds and scoped edits](docs/FIGMA_ORIGINAL.md).

Each strip below was built through the plugin in Figma Desktop.

**Music streaming** · Spotify-style · builds *Slow Burn*

<img src="docs/media/templates/01-music-streaming.jpg" alt="Music streaming template: Slow Burn home page and matching pages, built in Figma" width="100%">

**Payments platform** · Stripe-style · builds *Asterpay*

<img src="docs/media/templates/02-payments-platform.jpg" alt="Payments platform template: Asterpay home page and matching pages, built in Figma" width="100%">

**Sneaker store** · Nike-style · builds *Stride Supply*

<img src="docs/media/templates/03-sneaker-store.jpg" alt="Sneaker store template: Stride Supply home page and matching pages, built in Figma" width="100%">

**AI search assistant** · Google-style · builds *Openframe*

<img src="docs/media/templates/04-ai-search-assistant.jpg" alt="AI search assistant template: Openframe home page and matching pages, built in Figma" width="100%">

**Coffee shop** · Café & bakery · builds *Daybreak*

<img src="docs/media/templates/05-coffee-shop.jpg" alt="Coffee shop template: Daybreak home page and matching pages, built in Figma" width="100%">

**Startup launch page** · Dark launch · builds *Kinetic Fold*

<img src="docs/media/templates/06-startup-launch.jpg" alt="Startup launch page template: Kinetic Fold home page and matching pages, built in Figma" width="100%">

**3D shader animation** · Motion & WebGL · builds *Emberlight*

<img src="docs/media/templates/07-3d-shader-animation.jpg" alt="3D shader animation template: Emberlight home page and matching pages, built in Figma" width="100%">

**Retro desktop** · Y2K / retro · builds *Coastwave*

<img src="docs/media/templates/08-retro-desktop.jpg" alt="Retro desktop template: Coastwave home page and matching pages, built in Figma" width="100%">

**Developer platform** · Vercel-style · builds *Cloudmere*

<img src="docs/media/templates/09-developer-platform.jpg" alt="Developer platform template: Cloudmere home page and matching pages, built in Figma" width="100%">

**Productivity app** · Raycast-style · builds *Keybeam*

<img src="docs/media/templates/10-productivity-app.jpg" alt="Productivity app template: Keybeam home page and matching pages, built in Figma" width="100%">

**Hardware store** · Product catalogue · builds *Signal Objects*

<img src="docs/media/templates/11-hardware-store.jpg" alt="Hardware store template: Signal Objects home page and matching pages, built in Figma" width="100%">

**Studio portfolio** · Minimal editorial · builds *Northwind Studio*

<img src="docs/media/templates/12-studio-portfolio.jpg" alt="Studio portfolio template: Northwind Studio home page and matching pages, built in Figma" width="100%">

**Law & advisory firm** · Professional services · builds *Hartwell & Vale*

<img src="docs/media/templates/13-law-advisory-firm.jpg" alt="Law & advisory firm template: Hartwell & Vale home page and matching pages, built in Figma" width="100%">

**Travel planner** · Itineraries · builds *Paper Miles*

<img src="docs/media/templates/14-travel-planner.jpg" alt="Travel planner template: Paper Miles home page and matching pages, built in Figma" width="100%">

New designs build locally. Claude runs when you request an edit. Every time, hundreds of cursors do the work on the canvas, in the browser or live in your Figma file. They drag out frames, draw and fill shapes, round corners, snap cards into place and type every word. On a change they only touch what changes: moving, recolouring, retyping, deleting and adding.

## Build a website from the vault

The [original reference index](vault/Originals/README.md) includes 54 original collections, including dedicated café and travel-planner flows and 42 linked website studies. Try **architecture studio called “West Fold”**, **Wild Stem Lookbook**, or **Orbit Room Programme** in the Vault website workflow.

Choose **New → Vault website**, type a subject like **poker**, choose **100**, and press **Build**. In Figma Desktop the named cursors assemble the frame on your canvas. Poker uses MetalForge’s layout for the lobby and two companion vault setups for browsing and details. Iris shows the source in Versions.

Name a site directly, for example **recreate Stripe**, **recreate Poolsuite**, or **recreate MetalForge**, to rebuild its captured 1440 × 900 viewport. All 27 site captures have local templates. Iris preserves artwork at the original resolution as PNG image fills. It lifts lettering on uniform backgrounds into editable Inter text layers. Text inside gallery thumbnails and complex artwork stays in the image. Below-the-fold pages and interactions are outside the captures. Try **recreate Siteinspire**, **recreate Httpster**, **recreate Cofolios**, **recreate Viewport UI**, or **recreate Design Spells** to build the gallery homepage.

Choose **Guide me** to review a direction first, or **Build end-to-end** to use the recommendation. Give Iris a product, audience, primary action and any required sections. New editable boards adapt specific composition features such as display hierarchy or an indexed sequence. The website library keeps its original captures for explicit reference study.

The local composer works without model credentials. When configured and within the shared daily allowance, Expected Parrot can draft bounded copy for the board. In the Studio companion, generated landing pages and application views support browser interactions, preview checks, revision and restore.

For edits, set **ANTHROPIC_API_KEY** on the local Iris service. **IRIS_EDIT_MODEL** defaults to **claude-haiku-5-5**. Website edits send a compact selection of relevant layer labels, the edit request and allowed vault tokens. Claude can change copy, typography, colours and visibility or add a page based on another known setup. The server validates changes before the cursors apply them.

The site templates are committed in `references/sites.json`. `npm run build` refreshes the searchable image catalog and generates the plugin’s image fills and matching `references/raster-layouts.json` from the rebranded local vault captures. To retrace changed captures, run the two commands in `scripts/trace-sites.py` before building.

### Organize all reference websites in Figma

Open **Iris → Website library → Build vault library** with the local service connected. Iris creates a dedicated page with one named section per website, arranged in three columns. Each section contains the original-size rebranded desktop capture, an editable reconstruction, a navigation panel and a hero detail. The first full-resolution import gets its own page alongside any older traced library. Reopening it fills missing sections. The gallery runs entirely on the laptop and uses no model calls.

For a single site, try **recreate Stripe**. Its design opens as **Asterpay**. Custom website builds also get an organized section with editable details. Source provenance stays in the vault and build history. In the photographic reference, pixels outside the brand replacement regions match the source PNG. The editable reconstruction preserves artwork pixels and uses Inter for editable text.

To refresh the reference data after changing a capture, extract source text with the Vision script, run `scripts/trace-sites.py` on that OCR, then run `python3 scripts/brand-captures.py /tmp/iris-branded` and `python3 scripts/trace-sites.py /tmp/iris-branded/observations.json /tmp/iris-branded`. Rebuild the plugin.

## What the cursors do

| Task | What the cursor does |
| --- | --- |
| **Frame** / **Paint** | Drags out each screen and floods its background (or resizes and repaints it) |
| **Draw** | Drags out shapes with a live W × H readout |
| **Fill** | Clicks a shape and a colour ripple fills it (on a change, the new colour ripples over the old one) |
| **Round** | Pulls the corner handle to the new radius |
| **Align** | Drags containers onto the grid while smart guides snap; on a change, moves things to their new place, and their contents ride along |
| **Type** | Types each string with a caret; on a change, selects the old text and types the new |
| **Icon** / **Trace** | Places icons and draws chart lines |
| **Delete** | Selects a removed layer and it fades out |

Containers finish before anything that sits on them, and a small change gets a small crew.

## How it works

1. **Iris builds a document.** The local planner returns a flat list of nodes (frames, text, icons, images, shapes, lines). Each node names its parent and describes layout like flexbox: rows, columns, grids, gaps, padding, alignment and fill/hug sizing. `layout.js` computes exact geometry, so spacing and alignment come out clean however long the copy is. There are 90+ built-in stroke icons.
2. **Every node has a stable id.** For a change, Claude gets the current document and returns a patch: `set`, `add`, `remove`, `move` or `addScreen`. It never regenerates the whole design, so everything you didn't ask about stays exactly as it was.
3. **The crew plays the difference.** `crew.js` compares the old and new boards and schedules only the work needed. The browser and Figma replay the same timeline.
4. **Your own edits count.** In Figma, before each change, the plugin reads the frames back. Text you retyped, colours you changed, layers you deleted or resized, and positions inside absolute (stack) containers all become part of the design Claude edits.
5. **Versions.** Every build and change is a version. Undo/redo (⌘Z / ⇧⌘Z) or pick one in the Versions panel, and the crew animates the canvas back or forward to it.

## Set up Claude

Install Node.js 22 or later, then in this folder:

```sh
npm install
ANTHROPIC_API_KEY=sk-ant-... node server.mjs
```

You can also put the key in a `.env` file and run `node --env-file=.env server.mjs`. Open the printed browser URL, or paste the printed session key into ⚙ in the browser or the Figma plugin. Set `ELEVENLABS_API_KEY` too if you want to speak briefs instead of typing.

The edit model uses a compact response budget and a 30-second request timeout. Visual critique uses its separate model configuration.

## Use it

**Browser:** open **ui.html**. A demo build starts right away.
- Pick a crew size (50–1,000), type a brief and press **Build**.
- Once Claude is connected, the prompt switches to **Edit**: describe a change and press **Apply**. Click the pill to go back to **New**.
- Drag to pan. Pinch or Ctrl/⌘ + scroll to zoom. Double-click a screen to focus it, and press **F** to fit.
- Space plays and pauses, the arrow keys step through time and **R** replays. Drag the timeline to scrub.
- **Export SVG** downloads the board.

**Figma Desktop:** choose **Plugins → Development → Import plugin from manifest** and pick **manifest.json**, then run **Iris**. The crew builds native, editable frames. Each node is tagged with its design id, and the design is saved on the page, so you can close the plugin, edit by hand, reopen it and keep changing the design with words. Cancelling a first build removes it. Cancelling a change finishes it instantly, so nothing is left half-edited. Crews of up to 250 cursors are available in Figma.

## Talk to Iris (ElevenLabs)

Iris is also a voice design partner. Press the gradient mic in **Talk to Iris** and just talk: "design a loyalty app for a coffee shop called Bean", "what do you think of this screen?", "make the order button bigger", "undo that". An ElevenLabs agent listens and answers out loud, and its tools drive the studio: it searches the reference vault, builds new designs, critiques what you have selected (Claude looks at the exported frame), makes changes, steps through versions and pauses or cancels the crew.

Figma plugins can't open the microphone, so in Figma press **Open voice in browser**. The voice session runs in that browser tab, and the plugin listens on the local server's `/bridge`, so every build and change lands in your Figma file.

Setup, once: put `ELEVENLABS_API_KEY` in `.env.local`, then

```sh
npm install
npm run agent   # creates the Iris voice agent and saves its id to .iris-agent.json
npm start       # builds, then starts the server with .env / .env.local
```

The agent runs on `gemini-3.5-flash` with the Sarah voice; edit `scripts/agent.mjs` and run `npm run agent` again to change its prompt, voice or tools. Reference search reads `./vault` or the folder in `IRIS_VAULT`.

## Source

| File | Role |
| --- | --- |
| `layout.js` | Design document: validation, flexbox-style layout, patches, import from the kit, merging Figma edits |
| `icons.js` | Built-in stroke icon set |
| `designer.mjs` | Claude prompts, output schemas and validation |
| `server.mjs` | Local service: Claude edits (Anthropic SDK), ElevenLabs transcription, voice sessions, the plugin bridge and critique |
| `voice.js` + `voice-entry.js` | Talk to Iris: the ElevenLabs voice agent client and its tools |
| `scripts/agent.mjs` | Creates or updates the ElevenLabs agent |
| `crew.js` | Task graph for builds and diffs, cursor scheduling, sampling any moment of a run |
| `kit.js` | Local designer used without Claude |
| `screen-spec.cjs` | Board format and screen arrangement |
| `studio.js` + `template.html` | Browser studio and plugin panel |
| `figma.js` | Figma plugin: plays runs with native layers, stores and reads back the design |

After editing sources, run `npm run build` to regenerate **plugin.js** and **ui.html**.

## Verify

```sh
npm test
```

The tests cover the layout engine, patches, kit import and Figma read-back merging. They check that every task in a build or an edit runs exactly once and in order, and that runs end exactly on the new design. They also run the Claude designer flow and the Figma plugin against stand-ins for the API and for Figma: a build, then a change that edits nodes in place and keeps a manual edit, then a restore.

## Iris Studio

Build a working landing page or small application from a brief and your own reference notes. The browser stores the vault snapshots, selected references and versioned HTML locally. The companion shows the source of each design decision and the result of each tool.

The original responsive poster adapter, its plugin manifest and its shared-canvas tests are preserved in `poster-adapter/`. The root plugin uses the team’s current Iris design engine.

## Run locally

Use Node 24 for the local app. The optional Wasp archive requires Node 24.22.1 or later. From a fresh checkout:

```sh
npm ci
npm start -- --open
```

Browser Studio starts at **http://localhost:4739/studio/**. Plain `npm start` starts the server without opening a browser. The separate editable-board app is at **http://localhost:4739/**. Local design generation and exports do not need Wasp or API keys. Use the private session link printed by the server for optional authenticated features; keep its key private.

Figma Desktop imports the checked-in `manifest.json`. Run `npm run build` explicitly to refresh the plugin/browser editable-board assets after changing their source. In Figma, choose **Build end-to-end** or **Original** to build locally without entering a key. The optional connected planner and **Guide Me** in the plugin use the local service. Use **Vault template** only when you intend to reproduce a named template.

The SQLite project archive is optional and uses Wasp 0.26.1. See [the archive runbook](wasp-studio/README.md) for setup and [the operability checklist](docs/OPERABILITY.md) for separate application, browser, Figma, and live-provider checks.

## Your first build

Browser Studio opens with a quick-start card. Choose **Try an example** to build a real searchable Reading Room app without signing in, then use **Download HTML** or **Practice a revision**. Choose **Write a brief** to start your own design. **Tutorial** in the toolbar reopens the walkthrough.

## Try the reference-to-build flow

1. Drop Markdown notes and their screenshots together, select a folder, or click **Load design-vault demo**. Open a reference to inspect its original note, linked images and attribution.
2. Select **Founder audience · YC** from the demo. Open **Write a brief**, attach the selected note, and enter `Build a landing page named "Founder Workshop" for a startup accelerator`.
3. Review the reference decisions and choose **Build plan**. Try **Apply** inside the preview to prepare a local application draft.
4. Ask `Set title to Founder Field Notes` and apply the plan. Download the self-contained HTML, reload the page or restore an earlier version.
5. For an app, use **New design** and try `Build a searchable app named "Field Index" for design references`. Add an entry and shortlist it. The studio saves the generated artifact. Entries typed inside its demo preview last for that preview session.

**Device type** changes the canvas preview, not which devices the exported responsive HTML supports. **Pages to generate** sets one to four navigable pages for the next new design; one page has no additional route. Use **Edit only this page** to target a delivered page without rewriting the others.

Guide Me reads the current artifact locally and can ask for missing details before it proposes an edit. A question is not a build. Answer it, review the proposal, then approve it to save a new version. Cancelling keeps the last delivered version. Retry preserves the approved layout and pinned references.

The offline compiler uses a finite composition system and local raster traits, not image recognition or arbitrary code generation. When AI planning is enabled with `GEMINI_API_KEY`, a validated art direction can choose hierarchy, typography, content, and page-specific structure within the compiler's supported components. Reference images stay local and are not embedded in browser artifacts. The compiler checks isolated renders at 390 and 1024 pixels before saving. Exported navigation works offline; tracker and checklist entries are session-only. See [the original-design review](docs/ORIGINAL_DESIGN.md) for how to judge the output.

**Talk to your repository** uses a private ElevenAgents WebSocket session. Its six client tools can inspect this project, propose and build a design, cancel a run, dispatch a Codevisor worktree task and read its result. The server signs sessions with `ELEVENLABS_API_KEY` and `ELEVENLABS_STUDIO_AGENT_ID`. Successful dispatch returns a task ID; the completed task report identifies any code changes or commit.

Set secrets in the ignored `.env`. Scribe transcription requires `ELEVENLABS_API_KEY`. Spoken feedback also requires `ELEVENLABS_VOICE_ID`. The studio lets you edit a transcript in the companion before submitting it. Integration availability and evidence are recorded in [the integration map](docs/INTEGRATIONS.md).

The checked-in browser evidence shows the working companion, the revised mobile app, and the landing page informed by the founder reference. [Desktop build](docs/evidence/studio-desktop.png) · [Mobile revision](docs/evidence/studio-mobile.png) · [Founder landing](docs/evidence/founder-landing.png)

## Verify the studio

```sh
npm test
npx playwright install chromium
node tests/browser/journey.mjs
STUDIO_URL=http://localhost:4739/studio/ npx playwright test tests/vault.browser.spec.js
```

Start the built studio server first for browser checks. The journey script prints its temporary screenshot directory. To use an installed Chrome browser, set `CHROME_CHANNEL=chrome` for that script.

For the two build modes, run `node tests/browser/companion-modes.mjs` against the unauthenticated local Studio URL. It covers clarification, automatic delivery, Guided approval, stale sessions, version restore, retrying the approved layout after a failed render, and adding, shortlisting, searching and exporting entries on desktop and mobile. To also check the older editable-board interface, pass the local **Browser** URL from the server as `IRIS_BROWSER_URL` and run `node tests/browser/legacy-build-modes.mjs`. Both scripts accept `CHROMIUM_EXECUTABLE` for an existing local Chromium. Use a disposable server without provider credentials, and keep the Browser URL and its session fragment private.

The Studio can compile a local artifact even if a stale session is rejected. Protected services such as repository questions still require a current private session. After a successful retry, the delivered version appears both on the canvas and in the companion.
