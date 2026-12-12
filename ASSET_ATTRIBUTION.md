# Asset attribution

## VALORANT Jett ability icons

`public/assets/ui/valorant-jett/` contains the Jett Cloudburst, Updraft, Tailwind, and Blade Storm ability icons. The PNGs are from the VALORANT game asset mirror at [valorant-api.com](https://valorant-api.com), which exposes Riot Games' in-game assets.

Riot Games Developer Relations says its VALORANT public content catalog includes icons and is free to use: [VALORANT developer policy and assets](https://support-developer.riotgames.com/hc/en-us/articles/22698769097107-VALORANT).

VALORANT and its associated characters and marks belong to Riot Games. Frostline is an independent, unofficial project and is not endorsed by or affiliated with Riot Games.

## VALORANT armor outline

`public/assets/ui/valorant/armor-outline.png` is `tx_armor_icons_outline.png` from the [CommunityDragon VALORANT armor icon directory](https://explore.communitydragon.org/val/latest/shootergame/content/ui/screens/shared/icons/armor/). CommunityDragon describes itself as a volunteer archive of Riot game files and states that Riot does not endorse it. Riot Games owns the source game asset.

## Stylized FPS UI Lite

The user supplied `StylizedFPSUI_Lite` (Unreal Engine project) and
`StylizedFPSUI_Lite_Resources` (PNG and TTF counterparts). Their READMEs identify
this as the free Lite kit and list support at support@indigolay.com. The runtime
subset under `public/assets/ui/stylized/` is used for menus: confirm/cancel button
art, panels, background pattern, flat icons, and Rajdhani fonts. Both complete
supplied folders, including documentation and previews, are retained locally
under the ignored `source-assets/ui/` directory.

The kit's README credits Rajdhani to Indian Type Foundry under SIL OFL 1.1; the
license is included beside the shipped fonts. It describes the flat icons as
AI-generated then retouched/reviewed, and the sample background as AI-generated
demo artwork. `menu-art.webp` is an optimized copy of that background used only
behind the menus. It does not depict the playable Northstar Depot map. The Lite
kit does not include the full version's ready-made home or inventory screens;
Frostline's menu layout and browser interactions are implemented in TypeScript.

## LiminalProps TT-33

Copyright © 2026 LiminalProps. The user supplied `LiminalProps_TT33_Free_v1`.
Its license allows use/modification in commercial and non-commercial games and
shipping inside a finished project, while prohibiting standalone raw asset
redistribution. The full source remains in ignored `source-assets/tt33/`.
The game includes an optimized GLB with all eight animation clips, the authored
hands/camera, and PBR textures, plus the five supplied Foley sounds. Reload events
follow `timings.csv` at 0.90, 2.15, 2.96 and 3.25 seconds. The source license is
preserved at `public/assets/tt33/LICENSE.txt`.

## LiminalProps TT-33 shooting range

The user supplied `LiminalProps_TT33_Free_Shooting_Range_v1`, a compiled Windows
Godot demo. Its README states the weapon, sounds and animations match the TT-33
asset pack. The supplied LiminalProps license is preserved under
`public/assets/range/LICENSE.txt` and locally with the demo README under
`source-assets/range/`.

The browser practice mode adapts the reference lane using embedded concrete,
floor, steel, rubber, oak, paper target and bullet-hole textures, extracted
without running the executable and optimized as WebP. Lane geometry, hit
tracking, bullet mark pooling and lighting controls are TypeScript code; this
is a browser adaptation, not a Godot/Windows executable running on the web.

## Experimental environment packs

**Modular SciFi MegaKit [Standard]** was supplied by the user. Its included
`License_Standard.txt` identifies Quaternius as the creator and dedicates it under
CC0 1.0. The license is retained in the source copy and at
`public/assets/experimental/scifi/LICENSE.txt`. Its glTF files are installed with
corrected buffer paths and shared optimized texture paths; the menu preview is
from the supplied `Preview_1.png`.

The second supplied `glTF` folder contains 225 GLBs with EA03/Slavica naming and
embedded color-sheet textures, corresponding to the town pack selected by the
user. No license/readme was included in that folder. The complete source copy is
retained at `source-assets/environments/town`, and the files are installed in the
separate town runtime catalog. No authorship claim is made for either pack.

Both experimental scenes are original test arrangements of supplied pieces,
not recreations of promotional screenshots or changes to the default arena.
