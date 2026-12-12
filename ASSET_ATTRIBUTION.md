# Asset attribution

## VALORANT Jett ability icons

`public/assets/ui/valorant-jett/` contains the Jett Cloudburst, Updraft, Tailwind, and Blade Storm ability icons. The PNGs are from the VALORANT game asset mirror at [valorant-api.com](https://valorant-api.com), which exposes Riot Games' in-game assets.

Riot Games Developer Relations says its VALORANT public content catalog includes icons and is free to use: [VALORANT developer policy and assets](https://support-developer.riotgames.com/hc/en-us/articles/22698769097107-VALORANT).

VALORANT and its associated characters and marks belong to Riot Games. Frostline is an independent, unofficial project and is not endorsed by or affiliated with Riot Games.

## VALORANT armor outline

`public/assets/ui/valorant/armor-outline.png` is `tx_armor_icons_outline.png` from the [CommunityDragon VALORANT armor icon directory](https://explore.communitydragon.org/val/latest/shootergame/content/ui/screens/shared/icons/armor/). CommunityDragon describes itself as a volunteer archive of Riot game files and states that Riot does not endorse it. Riot Games owns the source game asset.

## PSX firearms basic kit

The user supplied the six FBX gun models and their corresponding PNG textures in
`PSX firearms basic kit`. The originals are retained locally under the ignored
`source-assets/psx-firearms/` directory. `scripts/pack-psx-assets.ts` converts them
into six self-contained GLBs under `public/assets/psx/`, preserving their textures
and UVs. No author or license file was included in the supplied directory.

The M8 rifle, pistol, animated hands, characters, sounds and muzzle flash remain
in use. The PSX guns use those hands with adapted grip poses, shared firing
feedback, and a procedural lowered reload gesture; the supplied FBXs do not
contain reload or weapon-part animations. The smoke grenade is not equipped:
this update adds firearms, and no smoke gameplay was implemented.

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
