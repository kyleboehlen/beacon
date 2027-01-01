import type { EngineInterface, Register } from 'claude-code'

const PANE = 'ports'
const URL_LINE = /^(\w+): (\w+:\/\/\S+)$/

export const register: Register = on => {
  on('session.start', async ($, event, next) => {
    await $.command.register({
      name: 'ports',
      description: "Show this checkout's dev URLs",
      immediate: true,
    })
    return next(event)
  })

  on('command.run', { command: 'ports' }, async $ => {
    await $.ui.open({ id: PANE, title: 'Ports', focus: true, closeOnEscape: true })
    return {}
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, event) => {
    const { Box, Link, Text } = $.ui.resolve(event)
    const rows = (await readPortLines($)).map(line => {
      const [, label, url] = URL_LINE.exec(line) ?? []
      return { line, label, url }
    })
    const labelWidth = Math.max(0, ...rows.map(row => row.label?.length ?? 0)) + 2

    return (
      <Box flexDirection="column">
        {rows.map(({ line, label, url }) =>
          label && url ? (
            <Box flexDirection="row">
              <Box width={labelWidth}>
                <Text dimColor>{label}</Text>
              </Box>
              <Link href={url} />
            </Box>
          ) : (
            <Text>{line}</Text>
          ),
        )}
      </Box>
    )
  })
}

// The script is the source of truth for ports (docs/worktrees.md), so the pane only draws what it prints.
async function readPortLines($: EngineInterface) {
  try {
    const root = await $.session.root()
    const { exitCode, stdout, stderr } = await $.process.run([`${root}/.agents/scripts/worktree.sh`, 'ports'])
    const output = exitCode === 0 ? stdout : stderr || `worktree.sh ports exited with code ${exitCode}`
    return output.trimEnd().split('\n')
  } catch (error) {
    return [error instanceof Error ? error.message : String(error)]
  }
}
