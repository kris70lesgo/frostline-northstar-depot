# Combat map correction

Replace the two asset sandboxes with opt-in free-for-all arenas. Keep Depot as
the default. The same map definitions must drive visual dimensions, collision,
server hit blocking, safe spawns and bot routes. New map rooms are namespaced by
map so identical external room codes cannot join different environments.

Orbital Station: reactor center with north/south openings, western covered tunnel
with midpoint exit, eastern cargo flank, perimeter rotations and staggered cover.
Slavic Quarter: winding streets around six building blocks, covered market flank,
fence screens and courtyard props. Exterior movement only; interiors remain solid.
Both offer bots and multiplayer from Maps, with the current weapon loadout.

Pointer lock is mandatory during play. Mouse deltas rotate the camera, cursor is
hidden, right mouse aims, Escape pauses/releases. Loading may require a fresh
Click to Play gesture; unsupported capture never falls back to drag looking.

Validation: browser loaded both scenes, walked and turned in Orbital Station,
observed moving bots, verified Escape pause, corrected town metallic import and
visually rechecked it. Automated checks cover all model references/dependencies,
spawn and center/flank connectivity, roof traversal, matching client/server bullet
blocking, two clients per new map, room isolation and movement validation.
