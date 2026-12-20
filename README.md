# 2086 · Crossing Lines

A browser strategy game about decisions under pressure. Watch a battle, take command at a turning point, then replay the same moment with different orders.

[Play 2086](https://riftline-skirmish.architects629546.chatgpt.site/) · [Game guide](2086_6.1.md) · [Film and book library](library/README.md) · [Campaign studio](library/campaign/README.md)

## Find your way around

| I want to… | Start here |
| --- | --- |
| Run or change the game | [Source guide](START-HERE.md) · [Browser files](public/) · [Local server](standalone/) |
| Review multiplayer and saves | [Room logic](lib/room-core.mjs) · [Local storage](standalone/storage.mjs) · [Protocol tests](standalone/test.mjs) |
| Watch a film or read its script | [Six films, two shorts and transcripts](library/README.md#films) |
| Read the trilogy or design books | [Local text and online PDFs](library/README.md#books) · [World model](library/world.json) |
| Explore the design history | [Research roadmap](library/roadmap/README.md) · [Identity and campaign](library/README.md#identity-and-campaign) |

## Run locally

Use Node.js 24 or newer. The game includes its maps, unit art, music, introductions and local multiplayer server. It needs no package installation or ChatGPT account.

```sh
git clone https://github.com/Zer0pa/2086.git
cd 2086
node standalone/serve.mjs
```

Open [the game](http://127.0.0.1:8080/) or [the War room](http://127.0.0.1:8080/#war). Keep the terminal open and press Ctrl+C to stop. If you downloaded a ZIP, extract it, open the folder containing this README and run the last command.

Edits in `public/` take effect on refresh. The local server uses its own room database. Personal saves, hosted rooms and deployment credentials are excluded.

## Media and documents

The game runs locally without a connection. Playing *The Seventh Day* uses the existing game site for the film segments. The local server checks each segment against the v6.1 file hashes. Set `RIFT_OFFLINE=1` to disable these requests.

The library keeps the books in plain text, transcripts, captions, shot descriptions, world data and campaign documents in the repository. Full videos, illustrated PDFs and large art packs are linked from their original sites.

## Work on a change

Start a branch from the latest `main`. Make one focused change per pull request. Describe how to reproduce it, the expected result and any remaining failures. If you have read-only access, supply a patch relative to the repository root and name the commit you started from.

```sh
node standalone/test.mjs
node standalone/front61/branch.mjs --short
```

The first command tests the multiplayer protocol and local replay recovery. The second prints outcomes for a small set of replay decisions. Compare those outcomes before and after simulation changes. Check controls in motion with mouse and touch when changing the interface.

The initial source is the standalone edition of v6.1. `SOURCE-FILES.sha256` covers the local game files. The hashes of the 55 optional files are in [media.json](standalone/media.json). Merging changes here does not deploy the hosted game.
