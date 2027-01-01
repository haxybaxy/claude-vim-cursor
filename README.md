# vim-cursor

https://github.com/user-attachments/assets/534e6ac8-bfc7-46d4-b7c4-fe385ccece91

Changes your terminal cursor to match Claude Code's vim mode: bar in INSERT,
block in NORMAL, underline in VISUAL. 

Claude Code does not send any cursor escape sequences for vim mode changes, so you can use this until the behavior gets implemented.

## Install

```
/plugin install vim-cursor --marketplace haxybaxy/claude-vim-cursor
```

Or from a shell:

```sh
claude plugin marketplace add haxybaxy/claude-vim-cursor
claude plugin install vim-cursor@claude-vim-cursor
```

Then run `/reload-plugins` in any open sessions. Vim mode has to be on (`/config`).

To change the shapes or make them blink:

```
/plugin configure vim-cursor@claude-vim-cursor
```

## Compatibility

macOS and Linux. Tested with Claude Code 2.1.358 in Ghostty, Terminal.app, Rex
and tmux on macOS. On Linux, only the terminal detection has been tested.

Other terminals should work if this turns your cursor into a bar:

```sh
printf '\033[6 q'
```

Doesn't work in the GNU screen that ships with macOS, or with
`hideVimModeIndicator` on.

## Development

```sh
claude --plugin-dir .     # run from source
claude plugin test .      # unit tests
python3 test/e2e.py       # runs claude in a pty and times each switch
```

## License

MIT
