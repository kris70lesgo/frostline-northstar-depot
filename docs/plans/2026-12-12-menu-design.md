# Stylized menu refresh

## Scope

Replace Frostline's ready room, loadout screen and menu dialogs using the supplied
Stylized FPS UI Lite Resources. Restyle pause and results as menu screens. Keep
the game HUD, weapons, map, movement, combat and relay implementation intact.

## Assets

The Unreal project and Resources folder are counterparts, as described by both
READMEs. Lite provides components rather than the full version's home screens.
Keep both complete source folders locally in `source-assets/ui/`. Ship PNG buttons,
panel art, system and weapon icons, the Rajdhani font/license, and a WebP version
of the sample background. The sample background is menu artwork, not the arena.

## Layout and behavior

- Charcoal panels, cream dialogs and the kit's yellow confirm buttons.
- Play: solo and multiplayer cards, callsign, room generation/join, actual tactical
  map, loadout summary and status.
- Loadout: primary/sidearm tabs, the original M8 rifle and pistol, selected stats and a
  return-to-play action.
- Controls and settings: native modal dialogs with keyboard dismissal/focus and
  the existing graphics/audio controls.
- Desktop menu fits 1280 by 720. Narrow screens stack the cards and scroll.
- Menu styles live in `src/menu.css` and are scoped to menu containers.

## Verification

Production build, desktop and narrow viewport checks, asset load errors, loadout
selection, settings/audio, controls/Escape, solo launch, pause/return, and two
browser tabs joining one generated multiplayer room. Compare game HUD markup
and styles with the prior revision to ensure the menu refresh stays scoped.
