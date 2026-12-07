# Submission playtest — December 7, 2026

Live game: https://frostline-northstar-depot.netlify.app

- Production build passed during Netlify deployment.
- Local and deployed WebSocket integration checks passed: room join, room isolation, cover blocking, damage, eliminations, respawns, and malformed messages.
- Two production browser clients joined PUBLIC and each received the other's player in its roster.
- Instant Play started with six bots. Rifle fire changed the displayed ammo from 30 to 29. Switching to the pistol showed 12 rounds.
- HUD uses centered numerical health, armor and ammunition, with unlimited reserve ammunition. Added bottom clearance for Netlify's badge.

To play together, open the live game on desktop, enter the same room code, and click Multiplayer. Use different callsigns. WASD moves, mouse aims, click fires, R reloads, and 1/2 changes weapons.

Run the relay check locally with `npx tsx scripts/check-relay.ts`. To check production, run `ARENA_URL=wss://frostline-northstar-depot.netlify.app/api/arena npx tsx scripts/check-relay.ts`.

Limits: desktop keyboard and mouse required; rooms use one in-memory server instance and reset on server restart. These checks are functional playtests, not a load test. The decorative Jett icons do not add Valorant abilities. Exact pixel parity with Valorant has not been certified.

Deployment was published directly through the authenticated Netlify CLI. Source repository: https://github.com/kris70lesgo/frostline-northstar-depot. No hackathon submission form was submitted by the assistant.
