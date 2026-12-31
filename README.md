<p align="center"><img src="assets/banner.svg" alt="mods: a usage HUD and a small pet for Claude Code" width="840"></p>

Two Claude Code mods for the band above the prompt, and a file tree that sits beside the chat.

`usage-hud` watches four things above the prompt: 5-hour limit, weekly limit, prompt-cache countdown and context used. All four share one slim strip. Each one has a small glowing ring beside its number, filled as far as what's left of each limit, with the time to its reset, the cache time left and context used. A gauge turns red and blinks when a limit drops under 15%, when, after the first tenth of the window, you're on track to run out before it resets, when the cache has under two minutes left, or when context passes 80%. Click the strip to open one card with the four gauges across the top, each limit bar marked with a small notch where an even pace would leave you, and two token bars under them, one for this session and one for every Claude Code session on this computer, each split into cache reads, cache writes, fresh input and output. The lifetime bar is read from the session transcripts under `~/.claude/projects`; usage from other computers or from claude.ai chats isn't counted. A third bar splits the context window by what fills it (conversation, MCP tools, system tools and the rest), since all of it is read from the cache again on every step. Below the bars are pace, projected run-dry time, cache hit rate (session and last request) and cost, then one small row of controls for the cache TTL, the guard, the keepalive, compaction, the theme and hiding the band. Click the card again to close it.

The session and lifetime bars are counted from the transcripts. Replies a resumed or forked session copies from an earlier transcript count once in the lifetime bar. Each scan reads only the bytes a transcript gained since the last one, so the HUD stays light in long sessions and a resumed session counts its earlier turns too. The cache countdown starts when a request is sent, and its TTL follows what the session actually writes, 5 minutes or 1 hour.

The cache guard holds a prompt once, puts it back in the prompt box and says why, when sending it would be expensive: the cache has gone cold, so the whole context would be written to it again, or context has just passed 50%, 70% or 85%, so every step re-reads that much. Press Enter again to send it anyway. It never holds a slash command, a prompt with an image, a prompt typed while Claude is working, the first one after a compaction, or anything a plugin or a background task sends.

Cache keepalive keeps the 1-hour cache from lapsing while you step away. About four minutes before it runs out, the HUD sends one short fork of the session that reads the whole cached prefix and answers with one word. A cache read renews the hour and costs about a tenth of the input price, where letting it lapse means writing the whole context again at twice the input price. Nothing is added to the conversation. It only pings a session that ran a turn in this process on the 1-hour TTL, holds over 20k tokens of context, and is one of your two most recently active sessions. It stops three hours after your last turn, when the 5-hour or weekly limit is under 10%, or for the rest of a pause once a ping finds the cache already gone. `/hud status` says how many times it kept the cache warm.

`pocket-pet` is a small pet that sits beside the gauges. Each project gets its own, picked from the project's folder so it's the same one every time you open it: a cat, bunny, bear or fox in one of 8 colours, with markings, an accessory and a name. Each also has a temper (bouncy, shy, drowsy, zoomy, nosy or smug) that sets how it walks, fidgets and talks. About one project in eight gets AUDA instead, a black and red baby dragon with a BOSS badge and lines of its own. NYX, a night dragon, and WISP, a grey cat that fades down to its eyes and grin, each turn up in about one project in sixty-four. A rare one also drops by for a few minutes now and then, and `keep` makes it stay.

The pet reacts to the session. While Claude works, its speech bubble cycles through verbs such as thinking… and brewing…. It has thirteen moods. It gets dizzy when tools fire in a burst, startled when one fails, sad when a turn is stopped, happy when one finishes and proud on every fifth turn in a row. When a limit or the context is nearly used up it says which. Leave it alone and it gets bored after a minute and falls asleep after three. Most of the time an idle, bored or busy pet fades now and then to a faint outline with only its eyes and mouth glowing.

On the desktop app it also notices the pointer. Come within about 20 pixels and it stops, follows the pointer with its eyes and leans that way. Rest the pointer on its face and it squints; press and hold and it dangles, kicks its feet and follows the pointer along the band, then trots home when you let go. A press on the middle of the pet also counts as a pet, through a clear button laid over the drawing, since the app gives a mod no click on the drawing itself. `/mochi tap` turns the button off, and `♥` counts either way.

It levels up as it watches turns finish and gets petted. It starts as a baby and grows at levels 5, 10 and 20. From level 10 it can be reborn: it starts over as a baby with a ★ by its name, and the next new pet is a rare one. It gets hungry over about four hours, when a `feed` button appears. Level, pets, hunger, the streak and the bubble theme are kept across sessions.

`fuse-tree` is a file tree that shows where Claude is working. Files Claude just wrote burn white and cool over ten minutes, uncommitted ones keep a faint glow, and the last three it changed hold fixed rows at the top. Folders stay closed and nothing scrolls unless you ask for it. It's built on [filetree](https://github.com/data-goblin/claude-code-filetree) by Kurt Buhler (MIT); [its README](fuse-tree/README.md) has the settings and what an edit costs.

All three draw as SVG on the desktop app. In the terminal the HUD and the pet fall back to plain text, and the tree to filetree's own look.

## Install

At the prompt of a terminal session:

```
/plugin install usage-hud --marketplace xzycd/mods
/plugin install pocket-pet --marketplace xzycd/mods
/plugin install fuse-tree --marketplace xzycd/mods
```

From a shell:

```bash
claude plugin install usage-hud --marketplace xzycd/mods
claude plugin install pocket-pet --marketplace xzycd/mods
claude plugin install fuse-tree --marketplace xzycd/mods
```

In the desktop app, where `/plugin` doesn't run: click + next to the prompt box, then Plugins, Add marketplace with `xzycd/mods`, then Add plugin.

Answer `y` to add the marketplace, then pick the user scope so the mods load in every session.

## Commands

- `/hud` hides or shows the gauges.
- `/hud status` prints the limits, cache and context as text, for a phone or anywhere the band isn't drawn.
- `/hud guard on` or `/hud guard off` turns the cache guard on or off. It starts on.
- `/hud keep on` or `/hud keep off` turns the cache keepalive on or off. It starts on.
- `/hud theme` cycles the colours: ember, ice, mint, gold, violet, mono. `/hud theme ice` picks one.
- `/hud ttl 5` or `/hud ttl 60` fixes the cache countdown; `/hud ttl auto`, the default, follows the session.
- `/mochi` draws a card with your pet, its level and xp bar, turns seen, hearts, streak and hunger.
- `/mochi theme` cycles the bubble's colour: black, slate, plum, forest, ocean, ember. `/mochi theme plum` picks one.
- `/mochi reroll` gives the current project a new pet. Each reroll that lands a common one raises the odds of a rare one next time. A reroll can also bring an axolotl, a chick, a bee or a coral pixel crab.
- `/mochi boss` summons AUDA to the current project.
- `/mochi night` summons NYX, and `/mochi grin` summons WISP.
- `/mochi hide` hides the pet in every session, and running it again brings it back.
- `/mochi crab` brings the pixel crab. While Claude works it types at a small laptop set down beside it; it throws its claws up when a turn lands and lets them hang when it dozes.
- `/mochi rebirth` restarts a level 10 pet as a baby with a ★.
- `/mochi tap` turns the press target over the pet off or on.
- `⋯` beside the pet opens the same choices as buttons: new pet, AUDA, NYX, WISP, crab, theme, rebirth and hide.
- `/fuse` shows or hides the file tree, and `/fuse <path>` opens it on another folder.

## Tests

```bash
claude plugin test usage-hud
claude plugin test pocket-pet
claude plugin test fuse-tree
```
