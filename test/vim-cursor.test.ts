import { expect, test } from 'claude-code/testing'

const INSERT = '-- INSERT -- (shift+tab to cycle)'
const NORMAL = '(shift+tab to cycle)'
const VISUAL = '-- VISUAL LINE -- (shift+tab to cycle)'

const hint = (text: string) =>
  ({
    plugin: 'vim-cursor',
    component: 'PromptHint',
    surface: 'terminal',
    requestId: 'hint',
    props: { hint: text, isDraft: false, isWorking: false },
  }) as const

// Stands for the host: answers the tty lookup and records each shape written.
const host = (on: any) => {
  const shapes: string[] = []
  on('process.run', (_: unknown, e: any) => {
    const argv: string[] = e.argv
    if (argv.length === 3) return { value: { exitCode: 0, stdout: '/dev/ttys999\n', stderr: '' } }
    expect(argv[3]).toBe('/dev/ttys999')
    shapes.push(argv[4]!)
    return { value: { exitCode: 0, stdout: '', stderr: '' } }
  })
  on('session.end', () => ({}))
  return shapes
}
const settle = async () => {
  for (let i = 0; i < 500; i++) await Promise.resolve()
}

test('each mode sets its shape', async ($, on) => {
  const shapes = host(on)
  for (const text of [INSERT, NORMAL, VISUAL, NORMAL, INSERT]) {
    const ui = await $.ui.mount(hint(text))
    await settle()
    await ui.unmount()
  }
  expect(shapes.filter((s, i) => s !== shapes[i - 1])).toEqual(['6', '2', '4', '2', '6'])
})

test('without vim mode the cursor is never touched', async ($, on) => {
  const shapes = host(on)
  const ui = await $.ui.mount(hint(NORMAL))
  await settle()
  await ui.unmount()
  expect(shapes).toEqual([])
})
