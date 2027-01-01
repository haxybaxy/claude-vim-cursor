import type { EngineInterface, Register } from 'claude-code'

// DECSCUSR parameters: ESC [ n SP q
const SHAPES: Record<string, number> = {
  'blinking block': 1,
  block: 2,
  'blinking underline': 3,
  underline: 4,
  'blinking bar': 5,
  bar: 6,
}
const TERMINAL_DEFAULT = 0

// A child process has no /dev/tty here, so find the terminal of the nearest
// ancestor that has one: the claude process. /proc comes first because minimal
// Linux images have no ps, or one without -p.
const FIND_TTY = `p=$PPID
while [ "\${p:-0}" -gt 0 ]; do
  t=$(readlink "/proc/$p/fd/1" 2>/dev/null)
  case $t in /dev/pts/*|/dev/tty*) echo "$t"; exit;; esac
  set -- $(ps -o tty= -o ppid= -p "$p" 2>/dev/null)
  case $1 in [a-z]*) echo "/dev/$1"; exit;; esac
  p=$2
done`

let current = TERMINAL_DEFAULT
let wanted: number | undefined
let tty = ''
let queue: Promise<void> = Promise.resolve()

const write = async ($: EngineInterface) => {
  if (wanted === undefined) return
  tty ||= (await $.process.run(['/bin/sh', '-c', FIND_TTY])).stdout.trim()
  const shape = wanted
  wanted = undefined
  if (tty) await $.process.run(['/bin/sh', '-c', 'printf "\\033[$1 q" > "$0"', tty, String(shape)])
}

// Writes run one at a time and only the newest shape is sent, so a fast
// Esc-then-i cannot land out of order. With no terminal to write to, the cursor
// is left alone.
const setCursor = ($: EngineInterface, shape: number) => {
  current = wanted = shape
  queue = queue.then(() => write($)).catch(() => {})
  return queue
}

export const register: Register = (on, options) => {
  const shapeFor = (mode: 'insert' | 'normal' | 'visual', fallback: number) =>
    SHAPES[String(options[mode])] ?? fallback
  const insert = shapeFor('insert', 6)
  const normal = shapeFor('normal', 2)
  const visual = shapeFor('visual', 4)

  let isVim = false

  // The footer line starts with "-- INSERT --" or "-- VISUAL --", and has
  // neither in NORMAL. Vim sessions open in INSERT, so until that has been seen
  // vim mode is off (or its indicator is hidden) and the cursor is not touched.
  on('ui.render', { component: 'PromptHint' }, ($, e, next) => {
    if (e.surface === 'terminal') {
      const mode = /-- (INSERT|VISUAL)\b/.exec(e.props.hint)?.[1]
      if (mode) isVim = true
      if (isVim) void setCursor($, mode === 'INSERT' ? insert : mode === 'VISUAL' ? visual : normal)
    }
    return next(e)
  })

  // Back from the external editor (ctrl+g), which may have reset the shape.
  on('prompt.change', ($, e, next) => {
    if (isVim && e.origin.kind === 'engine') void setCursor($, current)
    return next(e)
  })

  // After /clear or a resume the same process goes on.
  on('session.end', async ($, e, next) => {
    if (isVim && e.reason !== 'clear' && e.reason !== 'resume') await setCursor($, TERMINAL_DEFAULT)
    return next(e)
  })
}
