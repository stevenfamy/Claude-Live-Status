# Claude Live Status

A side panel for Claude Code that shows who is working, on what, and how long it will take. In English and German. [Deutsche Anleitung](README.de.md)

![The panel with one agent and with a whole team at work](images/live-status.png)

*Example data. A community plugin, not made by Anthropic.*

> A fork of [kromminga15-prog/Claude-Live-Status](https://github.com/kromminga15-prog/Claude-Live-Status) with a context card and a few fixes, see the [CHANGELOG](CHANGELOG.md).

## Install

In Claude Code:

```
/plugin install live-status --marketplace stevenfamy/Claude-Live-Status
```

In a terminal:

```
claude plugin install live-status --marketplace stevenfamy/Claude-Live-Status
```

In the desktop app: **+** next to the prompt box → **Plugins** → **Add marketplace** → `stevenfamy/Claude-Live-Status` → **Add plugin**.

## What's new in 1.11.1

- On Windows and on a Mac the picture card shows in every project, also without git or Unreal.
- On Windows the search for pictures now goes easy on the processor in very large folders too.

All changes: [CHANGELOG](CHANGELOG.md).

To update, run both commands, then restart Claude Code:

```
claude plugin marketplace update claude-live-status
claude plugin update live-status@claude-live-status
```

## What the panel shows

- **Usage limits:** 5 hours and week, when they reset, and whether they last at your pace.
- **Context:** how full the context window is, in tokens and percent.
- **Cache:** whether the prompt cache is warm or cold, how many tokens it holds, and for how long.
- **Folder:** its name, how many changes are not committed yet, the branch, and the main folder of a worktree.
- **Agents:** an animated figure for each trade, what it is doing, for how long, and an estimate of the time left.
- **Steps** of the current task: done, running and still to come.
- **Suggestions** the agents had along the way. Pick some and they go into your prompt box; you send them yourself.
- **The newest picture** of your project. Leaf through the last twelve, or click one to open it in full size.
- **Road map** of the whole project, with the hours still ahead. When a phase waits for your approval, a card with a button shows up.

A short tone sounds when Claude is done or needs you. The bell beside "Agents" turns it off.

## Arrange it your way

The two small arrows at the top right of each card move it up or down. The order is kept for all sessions. The cross on the picture card removes it.

| Command | What it does |
|---|---|
| `/live-status` | shows or hides the panel; `/reload-plugins` brings it back too |
| `/live-status en`, `de`, `auto` | sets the language |
| `/live-status reset` | puts the cards back in their first order |
| `/live-status picture` | removes the picture card, or brings it back |

## Your road map

Put a file `docs/roadmap.json` into your project. The panel follows it as it changes.

```json
{
  "goal": "A playable demo of 30 minutes",
  "phases": [
    { "name": "Phase 1: Movement", "state": "done" },
    { "name": "Phase 2: Combat", "state": "review" },
    {
      "name": "Phase 3: Open world",
      "state": "running",
      "hours": [4, 6],
      "steps": [{ "name": "Terrain", "done": true }, { "name": "Castle" }]
    },
    { "name": "Phase 4: Release", "state": "open", "hours": [2, 3] }
  ]
}
```

`state` is `done`, `review` (waits for your approval), `running` or `open`. Without such a file the card is left out.

## Good to know

- It runs in the **desktop app on Windows and on a Mac**, with full support for both. Elsewhere the panel may look different; terminals and other surfaces show the same content as text, without the arrows for the order.
- **Project pictures** are found on Windows and on a Mac in every folder but your home folder and whole drives. A small script that runs along (PowerShell on Windows, zsh on a Mac) looks for them in your project folder. The pictures stay on your computer.
- **Agents are asked to report.** The plugin adds a short note to each subagent's task, asking for a progress line and optional suggestions. That is where the percentages come from, and it costs a few extra tokens for each agent.
- The time left is an estimate.

## What else is in it

- **Clawd above the prompt box**, taken from [busy-clawd 1.3.3](https://github.com/samyin999/busy-clawd) by samyin999.

If you already have busy-clawd installed, turn it off, or Clawd will be there twice.

The file tree that came with it up to version 1.8.0 is gone. If you want it, install [filetree](https://github.com/data-goblin/claude-code-filetree) by Kurt Buhler.

## Licence

MIT, see [LICENSE](LICENSE). Clawd and a few helper functions from filetree (`hooks/system.ts`) are under the MIT licence too, see [licenses](licenses). The tones are cut from "100 CC0 SFX" by rubberduck (OpenGameArt, CC0).
