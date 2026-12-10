import { expect, test } from 'claude-code/testing'

import { lastParagraph, parseArgs } from './register'

test('liest nur den letzten Absatz ohne Markdown', async () => {
  expect(lastParagraph('Erledigt.\n\n```js\nx\n```\n\n**Soll ich** [das](a.md) committen?')).toEqual('Soll ich das committen?')
  expect(lastParagraph('a'.repeat(500)).length).toEqual(402)
})

test('Schalter-Argumente', async () => {
  expect(parseArgs('an')).toEqual({ scope: 'chat', on: true })
  expect(parseArgs('Projekt aus')).toEqual({ scope: 'projekt', on: false })
  expect(parseArgs('')).toEqual({ scope: 'chat', on: undefined })
})

test('Chat-Schalter geht vor Projekt-Schalter, Standard ist aus', async ($, on) => {
  on('session.id', () => ({ value: 'chat-1' }))
  on('session.cwd', () => ({ value: 'C:\\Projekt' }))
  const store = new Map<string, unknown>()
  on('store.get', (_, e) => ({ value: store.get(e.key) }))
  on('store.set', (_, e) => (store.set(e.key, e.value), { value: undefined }))
  const status = async (args: string) => (await $.command.run({
      command: 'vorlesen',
      args,
      origin: { kind: 'composer' },
      presentation: { isFullscreen: false, columns: 80 },
    })).text ?? ''
  expect(await status('')).toContain('hier AUS')
  expect(await status('projekt an')).toContain('hier AN')
  expect(await status('aus')).toContain('hier AUS')
  expect(await status('an')).toContain('hier AN')
})
