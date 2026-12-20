# 2086 · Crossing Lines · v6.1

Portable game with editable source. The full-length film streams on demand.

This is the standalone edition of the source published as version 46, commit `b13b2c896a8595de687fb44697b62bfda339f71e`. The browser code and gameplay assets match that revision. The local server also handles optional media listed in standalone/media.json. The included package.json provides local commands. The hosting platform, deployment tools, previous builds, live room data, personal saves and unreleased experiments are excluded.

## Run a checkout or download

1. Open a terminal in the folder containing this guide. If you downloaded a ZIP, extract it first.
2. Use Node.js 24 or newer. Run `node standalone/serve.mjs`. No package installation or ChatGPT account is needed.
3. Open [the local game](http://127.0.0.1:8080/) in a modern browser. Keep the terminal open. Stop the server with Ctrl+C.

The server reads the editable files in public directly. Refresh the page after making changes. The server defaults to the local machine only. It creates a local SQLite room database under ~/.riftline. Set RIFT_DATA to a fresh directory for isolated tests. Browser progress stays in that browser profile. Online rooms from the hosted game are separate. In-game links to external sites, including the separate cinema site, still need network access.

## Where to start

| Task | Files |
| --- | --- |
| Start screen, navigation and game modes | public/play.html and public/main.js |
| Game state and simulation | public/sim.js |
| Camera, battlefield and unit selection | public/battle.js and public/controls.js |
| Command interface | public/command.css, public/controls.css and public/orders.js |
| Visual effects and sound | public/fx.js and public/field-audio.js |
| Multiplayer | public/net.js, lib/room-core.mjs, standalone/storage.mjs and drizzle |
| Game features and controls | 2086_6.1.md |

The release notes use hosted links. To open a scene locally, copy the fragment beginning with # onto the local address. For example, [the War room](http://127.0.0.1:8080/#war) opens the replay collection.

## Working with an AI

Start with a copy. Ask the AI to read this guide and inspect the relevant files before editing. Request a patch with paths relative to this folder and a short test plan. Keep simulation, historical replay and save compatibility unless the change explicitly requires otherwise. Do not include local databases, saved matches or credentials when sharing the project.

Run `node standalone/test.mjs` for the room protocol checks. Run `node standalone/front61/branch.mjs --short` to compare a small set of replay decisions. Run `shasum -a 256 -c SOURCE-FILES.sha256` from the repository root before editing to verify the local game files. For books, films and campaign materials, see the [library](library/README.md).
