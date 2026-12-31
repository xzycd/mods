# fuse-tree

A file tree for Claude Code that shows where Claude is working and otherwise stays where you put it.

- The last three files Claude changed keep fixed rows at the top. Click one to find it in the tree.
- A file Claude just wrote burns white, then cools over ten minutes. Files it only read glow for about a minute. Files with uncommitted changes keep a faint glow on their names.
- When Claude works inside a closed folder, the folder glows and stays closed. Set `Follow Claude` to `on` if you want folders to open and the tree to scroll along.
- A spark runs down the branch to the file being edited. It stays on a file for at least 1.2 seconds, so quick edits across several files don't make it flicker.
- Edits less than 45 seconds apart chain into a badge (×2, ×3, …), and the ring charges while the chain lasts.
- The big number is lines added since the last commit. The number in the ring is how many files changed.
- A commit sends a wave out of the ring and lets the heat out.
- The small bars on a row show how big its change is next to the biggest one in view.

## Install

```
/plugin install fuse-tree --marketplace xzycd/mods
```

`/fuse` shows or hides it, `/fuse <path>` opens it on another folder. `Shortcuts` at the bottom lists the keys.

Settings are in `/config` under fuse-tree. `Glow colour` takes ember, ice, mint, gold, violet or mono, or follows `/hud theme` when usage-hud is on. `Glow and motion` off keeps the colours and stops everything moving; the system's reduced motion setting does the same.

The glow draws in the desktop app. The terminal gets the plainer tree this mod started from, which scrolls to Claude's edits unless `Follow Claude` is `off`.

## Cost per edit

Measured with `claude plugin test` on 31 December 2026: 20 edits in a repo with two folders of 120 files, on the desktop surface, with ten chat messages on screen and the tree set to follow Claude.

| | filetree 0.15.4 | fuse-tree 0.2.0 |
|---|---|---|
| Time per edit | 68 ms | 22 ms |
| Pane redraws per edit | 3 | 1.25 |
| Chat messages rechecked per edit | 20 | 0 |
| Processes started per edit | 4.15 | 2 |
| Size of one drawing | 194 KB for 48 rows | 114 KB for 123 rows |
| Click sandboxes in the pane | 65 | 9 |
| File checks in two idle minutes | 240 | 48 |

With the default `calm` setting folders stay closed, and an edit took 8 ms. Times vary by a third or so between runs; the counts don't.

## Credit

The file, git, search and preview code comes from [filetree](https://github.com/data-goblin/claude-code-filetree) 0.15.4 by Kurt Buhler and its contributors, under the MIT licence in `LICENSE`. fuse-tree replaces the desktop drawing and adds the heat, the chain badge, the fuse and the three fixed rows. Both can be on at once.
