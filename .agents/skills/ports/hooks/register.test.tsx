import { expect, test } from 'claude-code/testing'

const PANE = {
  plugin: 'ports',
  component: 'Pane',
  requestId: 'ports',
  surface: 'terminal',
  props: {
    title: 'Ports',
    isFocused: true,
    bodyColumns: 60,
    placement: 'inline',
    scroll: { offset: 0, bodyRows: 10 },
    view: {},
  },
} as const

const CHARLIE = '/work/beacon-charlie'

const finished = (exitCode: number, stdout: string, stderr: string) => ({
  value: { exitCode, stdout, stderr, isStdoutTruncated: false, isStderrTruncated: false },
})

test('/ports opens a pane that takes the keyboard and closes on Escape', async ($, on) => {
  const opened: unknown[] = []
  on('ui.open', (_, event) => {
    opened.push(event)
    return { value: { isPlaced: true } }
  })

  const answer = await $.command.run({
    command: 'ports',
    args: '',
    origin: { kind: 'composer' },
    presentation: { isFullscreen: true, columns: 120 },
  })

  expect(opened).toHaveLength(1)
  expect(opened[0]).toMatchObject({ id: 'ports', title: 'Ports', focus: true, closeOnEscape: true })
  expect(answer).toEqual({})
})

test("the pane draws one row for each line this checkout's worktree.sh ports prints", async ($, on) => {
  on('session.root', () => ({ value: CHARLIE }))
  on('process.run', (_, event) => {
    expect(event.argv).toEqual([`${CHARLIE}/.agents/scripts/worktree.sh`, 'ports'])
    return finished(
      0,
      'Frontend: http://localhost:5473\n' +
        'Backend: http://localhost:5302\n' +
        'Storybook: http://localhost:6306\n' +
        'Mailpit: http://localhost:8325\n' +
        'Mongo: mongodb://localhost:27317\n',
      '',
    )
  })

  const ui = await $.ui.mount(PANE)
  const labels = await ui.findAll({ type: 'Text' })
  const links = await ui.findAll({ type: 'Link' })
  const columns = (await ui.findAll({ type: 'Box' })).filter(box => box.props.width !== undefined)

  expect(labels.map(label => [label.text, label.props.dimColor])).toEqual([
    ['Frontend', true],
    ['Backend', true],
    ['Storybook', true],
    ['Mailpit', true],
    ['Mongo', true],
  ])
  expect(columns.map(column => column.props.width)).toEqual([11, 11, 11, 11, 11])
  expect(links.map(link => link.props.href)).toEqual([
    'http://localhost:5473',
    'http://localhost:5302',
    'http://localhost:6306',
    'http://localhost:8325',
    'mongodb://localhost:27317',
  ])
})

test('a script that exits with an error draws the error', async ($, on) => {
  const refusal =
    'worktree: /work/review is a linked worktree but not a dev slot; ' +
    'slots are ../beacon-<slot> for one of: alpha bravo charlie delta echo'
  on('session.root', () => ({ value: '/work/review' }))
  on('process.run', () => finished(1, '', `${refusal}\n`))

  const ui = await $.ui.mount(PANE)
  const rows = await ui.findAll({ type: 'Text' })

  expect(rows.map(row => row.text)).toEqual([refusal])
})

test('a script that cannot start draws why', async ($, on) => {
  on('session.root', () => ({ value: CHARLIE }))
  on('process.run', () => ({ deny: 'spawn ENOENT' }))

  const ui = await $.ui.mount(PANE)

  expect(await ui.find({ type: 'Text', text: /ENOENT/ })).toBeDefined()
})
