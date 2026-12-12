# FROSTLINE: AFTERGLOW

Browser FPS built with TypeScript, Three.js, Vite, and a Node WebSocket match server.

## Play locally

Use Node 24, then:

```sh
npm install
npm run dev
```

Open http://localhost:5173. Netlify Dev runs the Vite frontend and the same Netlify Server WebSocket backend used in production. Use `npm run dev:standalone` only when you need the standalone local relay.

- **Instant Play:** six local bots, shooting, cover, headshots, regeneration, respawn, and an eight-minute / twenty-elimination match.
- **Multiplayer:** up to eight human players per room. Enter the same room code on each client. The server owns health, ammo, shot cadence, hit resolution, scores, spawn points, and the match clock. There are no local bots in this mode.

For another device on the same Wi-Fi, use the host computer's LAN IP with port 5173. Remote friends use the deployed Netlify URL and enter the same room code.

## Controls

WASD move; mouse aim; left mouse fire; hold right mouse to aim down sights; 1 / 2 swap primary and sidearm; Shift sprint; Space jump; R reload; Tab scoreboard; Escape menu. Automatic weapons fire while held; semi-automatic weapons fire once per click. Desktop keyboard and mouse are required. Multiplayer continues while the menu is open.

## Weapons

The loadout contains the M8 rifle and M8 pistol. Each has its own fire rate, spread, recoil, magazine, and reload duration. Select them during a match with **1** and **2**.

## Assets and rendering

[M8’s Stylized Shooter Kit](https://m8-workshop.itch.io/m8s-stylized-shooter-kit) by M8 WORKSHOP supplies the weapons, hands, soldiers, animation clips, magazines, sounds, muzzle flash, arena cover, lamps, and surface textures. Frostline arranges those assets in the Northstar Depot arena. Converted web files live in `public/assets/m8/`.

The renderer instances the cover geometry, caches static shadows, and offers Auto / High / Low graphics settings.

## Build and checks

```sh
npm run build
npx tsx scripts/check-relay.ts
```

The relay integration check starts an isolated HTTP server and real WebSocket clients. It covers room membership and isolation, blocked shots, damage, eliminations, respawns, and malformed messages.

## Netlify Unwrapped

Frostline is a browser game for the **Track 1: holiday games** theme. Multiplayer is powered by **Netlify Server**: its long-lived Node server accepts `/api/arena` WebSocket connections, validates player movement and fire, resolves hits, and broadcasts each match in real time. Instant Play remains available as a local bot match. Both modes are free to play without accounts or API keys.

The Netlify Server entry is `netlify/server/index.ts`. `netlify.toml` builds the static Vite client, routes `/api/*` to the server, targets Node 24, and sets the server to one instance so in-memory rooms are shared. This is suitable for the hackathon playtest scale; matches end if that instance restarts, and one instance limits total concurrent connections. The server is configured for Frankfurt (`fra`) to reduce round-trip time for players in India and Europe. Netlify Server is in Early Access and requires a credit-based Netlify team.

Run `npm run dev` to use Netlify Dev locally. Run `npm run build` and `npx tsx scripts/check-relay.ts` before submitting. Deploy the repository to Netlify with the project root as its base directory; the app and WebSocket backend deploy together. Once deployed, share the Netlify site URL and have players enter the same room code. The `/api/health` endpoint reports whether the real-time backend is up.

Netlify Unwrapped requires a new app created on or after December 1, a live free-to-use Netlify deployment, and meaningful use of the track's featured primitive. Submissions close December 7, 2026 at 11:59pm Pacific Time. Check the [official rules](https://www.netlify.com/unwrapped/rules/) and [submission page](https://www.netlify.com/unwrapped/submit/) before entering.

`npm run preview` serves static assets only. Use Netlify Dev or the deployed site to exercise multiplayer.

The Unreal source and intermediate UE Viewer exports are stored locally under `source-assets/`. To rebuild the game-ready GLBs from the exported models and clips:

```sh
python3 scripts/pack-m8-assets.py "source-assets/M8 web export" "source-assets/M8s Stylized Shooter Kit (Full)/Content" public/assets/m8
```

### M8 arsenal

The default loadout uses the original M8 rifle and M8 pistol, with the TT-33 available as an optional sidearm. Use **1 / 2** to switch
between them in a match. Both keep their original hand and weapon animations,
recoil, muzzle flashes, sounds and reloads. Reserve ammo is unlimited, with
finite magazines. The six added PSX firearms and their runtime assets have been
removed from the game.

To check the original weapons against the authoritative relay:

```sh
npx tsx scripts/check-arsenal.ts
```

### Stylized menus

The ready room, loadout, settings/controls dialogs, pause and results menus use
the supplied Stylized FPS UI Lite Resources. `src/menu.ts` owns menu markup and
navigation; `src/menu.css` scopes its appearance to menu containers. Gameplay,
weapons and the existing in-game HUD are unchanged by this UI refresh.

The Unreal project and complete PNG resource pack are retained locally at
`source-assets/ui/`. Only the runtime menu assets are shipped under
`public/assets/ui/stylized/`. The city background is the kit's sample menu artwork;
the tactical overview shows the actual playable Northstar Depot layout.

### TT-33 sidearm

Choose **Loadout → Sidearm → TT-33**, wait for the loading message to complete,
then enter a match and press **2**. The original M8 weapons remain available.
The TT-33 uses its own gloved arm rig, authored camera and all eight supplied
clips (equip, idle, fire, aim transitions/idle/fire, and full reload), rather than
attaching its model to the M8 hands. It has an eight-round magazine and unlimited
reserve ammo. Its full reload takes 4.667 seconds, with four Foley cues driven
by animation time, so pausing also pauses the cue timeline. The fifth sound is
used for firing. The TT-33 model loads on demand when selected or encountered
in multiplayer; playing with the original weapons alone does not download it.

The source GLB's color textures are resized to at most 1024 pixels, with normal
and material maps at 512 pixels. Rigs, geometry and clips are retained. Repack
with the bundled Python environment (requires Pillow):

```sh
python scripts/pack-tt33.py 'source-assets/tt33/1_Models/GLB/TT33.glb'
npx tsx scripts/check-tt33.ts
npx tsx scripts/check-arsenal.ts
```

### Shooting range

Click **Shooting Range ↗** inside the Instant Play card. This loads a browser
adaptation of the supplied LiminalProps Windows shooting-range demo, with its
concrete/wood/steel/rubber textures and paper target. The Windows executable is
not run or embedded; the lane geometry and behavior are implemented in Three.js.

The range starts with the TT-33 and its own animated hands. You can switch to
your M8 primary with **1** and back with **2**. Practice has no bots or time limit.
**T** clears bullet marks and resets hit/shot/accuracy/score counters. **L** toggles
lighting, including viewmodel lights. **Esc** opens the normal pause menu.
Bullet marks use a fixed pool of 128 instances. Range textures load on demand.
Solo bot play and multiplayer continue to use Northstar Depot.

`npx tsx scripts/check-range.ts` checks collision, hits/misses, scoring, range,
decal limits, reset and lighting. `scripts/pack-range.py` extracts and optimizes
the embedded Godot demo textures/reference images without executing the .exe.

### New combat maps (opt-in)

Open **Maps** and choose **Orbital Station** or **Slavic Quarter**, then select
**Play with Bots** or **Multiplayer**. Friends must use the same map and room code.
Northstar Depot remains the default. Each new map supports six bots or eight
networked players, with 8-minute rounds and a 20-elimination goal.

Orbital Station has an enclosed ten-meter containment hall, layered wall panels,
upper service ledges, a roofed bypass and staggered cargo cover. The Standard/free
pack includes 190 models but no specimen tank or assembled demo scene. Its central
chamber uses custom browser glass/rings around the supplied rigged Cyclop alien;
this is a reference-inspired reconstruction, not the promotional scene. Slavic Quarter has winding exterior streets between
buildings, a roofed market passage and courtyard cover. Both use a flat playable
floor and solid building exteriors; building interiors are not navigable.
Shared placement dimensions drive visual scale, client movement, bot navigation,
server movement and bullet blocking. Respawns favor distant, occluded locations.

During a match, pointer lock hides the cursor and mouse movement turns the camera.
Escape releases it and opens pause. If asynchronous loading consumes browser user
activation, **Click to Play** requests capture from a fresh click. There is no drag
look fallback. Multiplayer continues while a player is paused.

Both complete source packs remain in `source-assets/environments/`. Runtime
catalogs contain 190 sci-fi and 225 town models. Maps load selected pieces only
when opened. Repeated pieces are instanced; materials remain scoped to their
source models because names are not unique across assets. The sci-fi card uses
the pack promotional preview rather than a gameplay screenshot.

Rebuild asset catalogs with:

```sh
python scripts/pack-environments.py
npx tsx scripts/catalog-environments.ts
npx tsx scripts/check-experimental.ts
```
