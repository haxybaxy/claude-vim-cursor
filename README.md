# vim-cursor

A Claude Code plugin that makes the terminal cursor follow vim mode, so you can
tell the modes apart at a glance.

| Mode | Cursor |
| --- | --- |
| INSERT | bar |
| NORMAL | block |
| VISUAL, VISUAL LINE | underline |
| after Claude Code exits | the terminal's default |

It needs vim mode (`"editorMode": "vim"`), macOS or Linux, and a terminal that
supports cursor shapes (DECSCUSR). It works with any status line, and in tmux.

## Install

From a checkout:

```sh
claude plugin marketplace add ~/work/claude-vim-cursor
claude plugin install vim-cursor@claude-vim-cursor
```

Sessions that are already open need `/reload-plugins`. To change the shapes, or
make them blink, set the plugin's options in `/config`.

## How it works

`hooks/register.ts` hooks the footer line under the prompt (`PromptHint`), whose
text starts with `-- INSERT --` or `-- VISUAL --`. Claude Code redraws it on each
mode switch, and the plugin then writes the matching escape sequence to the
terminal the `claude` process runs in. Nothing runs between switches.

Limits:

- With `hideVimModeIndicator` on, the footer has no mode text, so the plugin
  leaves the cursor alone.
- `Esc` takes about 50 ms longer than other keys in terminals where Claude Code
  has to wait to tell it from an escape sequence.

## Develop

```sh
claude --plugin-dir .          # run this checkout
claude plugin validate .
claude plugin test .           # unit tests
python3 test/e2e.py            # real claude in a pty, with timings; no model calls
tsc --noEmit -p .              # after the plugin has loaded once (writes its types)
```
