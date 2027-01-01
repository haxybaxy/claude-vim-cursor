# vim-cursor

A Claude Code plugin that makes the terminal cursor follow vim mode, so you can
tell the modes apart at a glance.

| Mode | Cursor |
| --- | --- |
| INSERT | bar |
| NORMAL | block |
| VISUAL, VISUAL LINE | underline |
| after Claude Code exits | the terminal's default |

The shape changes as you press the key. It works with any status line.

## Requirements

- Claude Code with plugin hook modules (built and tested on 2.1.358)
- macOS or Linux (on Windows, use WSL)
- Vim mode: choose it in `/config`, or put `"editorMode": "vim"` in
  `~/.claude/settings.json`
- A terminal that can change its cursor shape. To check yours, run this in a
  shell; the cursor should turn into a bar:

  ```sh
  printf '\033[6 q'; sleep 2; printf '\033[0 q'
  ```

## Install

In a Claude Code terminal session:

```
/plugin install vim-cursor --marketplace haxybaxy/claude-vim-cursor
```

1. Answer `y` to add the marketplace.
2. Pick a scope. *User* turns the plugin on in all your projects.
3. Choose the cursor shapes, or keep the defaults.

Or from a shell:

```sh
claude plugin marketplace add haxybaxy/claude-vim-cursor
claude plugin install vim-cursor@claude-vim-cursor
```

Run `/reload-plugins` in sessions that were already open. Then press `Esc` and
`i` in the prompt to see it work.

Claude Code warns that it can't check what the plugin's hooks do, as it does for
plugins that contain code. This one listens to three events (the footer being
drawn, the prompt being changed for you, and the session ending) and runs
`/bin/sh` to find the terminal and write the cursor sequence to it. It is all in
[`hooks/register.ts`](hooks/register.ts).

### Change the shapes

```
/plugin configure vim-cursor@claude-vim-cursor
```

Each mode can be `bar`, `block` or `underline`, or the `blinking` version of one.

### Update or remove

```sh
claude plugin marketplace update claude-vim-cursor
claude plugin update vim-cursor@claude-vim-cursor

claude plugin uninstall vim-cursor@claude-vim-cursor
claude plugin marketplace remove claude-vim-cursor
```

## Compatibility

| Where | Status |
| --- | --- |
| Ghostty, macOS Terminal, Rex | Works; used in the real app |
| tmux 3.7 | Works. On exit tmux sets its own default, a steady block |
| GNU screen 4.00.03 (the one in macOS) | Doesn't work: screen drops the sequence |
| Linux | The terminal lookup and write were tested on Debian, Ubuntu, Fedora and Alpine images, with and without `ps`. Not yet run with Claude Code itself |
| iTerm2, kitty, WezTerm, Alacritty, Warp, VS Code, Zed, JetBrains, GNOME Terminal, Konsole, Windows Terminal with WSL, ssh | Not tried in the real app. With each one's environment variables set, Claude Code uses the real cursor and the plugin sends the right sequences, so it comes down to the `printf` check above |

Known limits:

- With `hideVimModeIndicator` on, the plugin can't see the mode and leaves the
  cursor alone.
- `Esc` takes about 50 ms longer than other keys in terminals where Claude Code
  has to wait to tell it from the start of an escape sequence.

## How it works

`hooks/register.ts` hooks the footer line under the prompt (`PromptHint`), whose
text starts with `-- INSERT --` or `-- VISUAL --`. Claude Code redraws it on each
mode switch, and the plugin then writes the matching escape sequence (DECSCUSR)
to the terminal the `claude` process runs in.

## Develop

```sh
claude --plugin-dir .          # run this checkout
claude plugin validate .
claude plugin test .           # unit tests
python3 test/e2e.py            # real claude in a pty, with timings; no model calls
tsc --noEmit -p .              # after the plugin has loaded once (writes its types)
```

## License

[MIT](LICENSE)
