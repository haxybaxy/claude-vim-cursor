#!/usr/bin/env python3
"""Runs the real `claude` in a pty, switches vim modes and times each cursor
shape sequence as the terminal receives it. Sends no prompt, so no model call.

    python3 test/e2e.py             this checkout, with user settings left out
    python3 test/e2e.py --installed whatever your own settings load
"""
import fcntl, os, pty, re, select, struct, sys, termios, time

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARGS = [] if '--installed' in sys.argv else [
    '--plugin-dir', REPO, '--setting-sources', 'project,local', '--settings', '{"editorMode":"vim"}']
ESC, BLOCK, LINE, BAR = b'\x1b', '2', '4', '6'
STEPS = [('Esc', ESC, BLOCK), ('i', b'i', BAR), ('Esc', ESC, BLOCK), ('v', b'v', LINE), ('Esc', ESC, BLOCK),
         ('V', b'V', LINE), ('Esc', ESC, BLOCK), ('cw', b'0cw', BAR), ('Esc', ESC, BLOCK), ('A', b'A', BAR),
         ('Esc then i, fast', None, BAR)]

env = {k: v for k, v in os.environ.items() if not k.startswith(('CLAUDE', 'REX_', 'TMUX'))}
pid, fd = pty.fork()
if pid == 0:
    os.chdir(os.path.dirname(REPO))
    os.execvpe('claude', ['claude', *ARGS], env)
fcntl.ioctl(fd, termios.TIOCSWINSZ, struct.pack('HHHH', 40, 140, 0, 0))


def pump(seconds):
    start, seen = time.time(), []
    while time.time() - start < seconds:
        if not select.select([fd], [], [], 0.002)[0]:
            continue
        try:
            data = os.read(fd, 65536)
        except OSError:
            break
        if b'\x1b[c' in data:
            os.write(fd, b'\x1b[?62;22c')
        seen += [(s.decode(), round((time.time() - start) * 1000)) for s in re.findall(rb'\x1b\[(\d) q', data)]
    return seen


failed = 0


def check(name, seen, want):
    global failed
    ok = bool(seen) and seen[-1][0] == want
    failed += not ok
    first = next((ms for s, ms in seen if s == want), None)
    print(f"{'ok  ' if ok else 'FAIL'} {name:18} {first if first is not None else '-':>5} ms   {seen}")


check('startup', pump(7), BAR)
os.write(fd, b'hello world')
pump(0.5)
for name, keys, want in STEPS:
    if keys is None:
        os.write(fd, ESC); early = pump(0.08); os.write(fd, b'i')
        check(name, early + pump(0.8), want)
    else:
        os.write(fd, keys)
        check(name, pump(0.8), want)
seen = []
for wait in (0.5, 0.4, 2):
    try:
        os.write(fd, b'\x03')
    except OSError:
        break
    seen += pump(wait)
check('exit resets', seen, '0')
sys.exit(bool(failed))
