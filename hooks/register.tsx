import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Switches } from '../types'

// Was die Leiste über dem Eingabefeld zeigt; wird bei jedem Umschalten neu gesetzt.
const switches = atom({ plugin: 'vorlesen', key: 'switches' } as const, { now: false, chat: null, projekt: false })

const VOICE = 'de-DE-KatjaNeural'
// Edge-Stimme (kostenlos, braucht Internet); ohne Internet die Windows-Stimme.
const SPEAK_PS = `
[Console]::InputEncoding=[Text.Encoding]::UTF8
$t=[Console]::In.ReadToEnd(); $d="$env:TEMP\\claude-vorlesen-$([guid]::NewGuid())"; $txt="$d.txt"; $mp3="$d.mp3"
[IO.File]::WriteAllText($txt,$t)
$e=(Get-Command edge-tts -EA 0).Source; if(-not $e){$e="$env:USERPROFILE\\.local\\bin\\edge-tts.exe"}
& $e --voice ${VOICE} --file $txt --write-media $mp3 2>$null
$ok=$LASTEXITCODE -eq 0
# Sperre über alle Chats: nur eine Ansage zur Zeit, die anderen warten (höchstens 5 Minuten).
$m=New-Object Threading.Mutex($false,'Local\\claude-vorlesen')
try{$got=$m.WaitOne(300000)}catch{$got=$true}
if($got){try{
if($ok){Add-Type -AssemblyName PresentationCore; $p=New-Object System.Windows.Media.MediaPlayer; $p.Open([uri]$mp3); $p.Play(); $i=0; while(-not $p.NaturalDuration.HasTimeSpan -and $i -lt 50){Start-Sleep -m 100; $i++}; if($p.NaturalDuration.HasTimeSpan){Start-Sleep -m ([int]$p.NaturalDuration.TimeSpan.TotalMilliseconds+300)}; $p.Close()}
else{Add-Type -AssemblyName System.Speech; (New-Object System.Speech.Synthesis.SpeechSynthesizer).Speak($t)}
}finally{$m.ReleaseMutex()}}
Remove-Item $txt,$mp3 -EA 0
`

// Markdown raus, letzter Absatz (dort steht meist die Frage), höchstens 400 Zeichen.
export function lastParagraph(md: string): string {
  const plain = md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[`*_#>|]/g, '')
  const parts = plain.split(/\n\s*\n/).map(p => p.replace(/\s+/g, ' ').trim()).filter(Boolean)
  const last = parts.at(-1) ?? ''
  return last.length > 400 ? last.slice(0, 400) + ' …' : last
}

let queue: Promise<unknown> = Promise.resolve()
let lastSpokeAt = 0

// Kleinschreibung: C:\\x und c:\\x sind derselbe Ordner. Ein Worktree zählt als eigenes Projekt.
async function projectKey($: EngineInterface): Promise<string> {
  return `projekt:${(await $.session.cwd()).toLowerCase()}`
}

// Chat-Schalter schlägt Projekt-Schalter; ohne beides: aus.
// shortcut: Chat-Schalter bleiben gespeichert (je ein paar Bytes), damit ein fortgesetzter Chat sie behält.
async function isOn($: EngineInterface): Promise<boolean> {
  const chat = await $.store.get(`chat:${await $.session.id()}`)
  if (typeof chat === 'boolean') return chat
  return (await $.store.get(await projectKey($))) === true
}

export function parseArgs(args: string): { scope: 'chat' | 'projekt'; on?: boolean } {
  const words = args.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const scope = words[0] === 'projekt' ? 'projekt' : 'chat'
  const word = words.at(-1)
  return { scope, on: word === 'an' ? true : word === 'aus' ? false : undefined }
}

async function setSwitch($: EngineInterface, scope: 'chat' | 'projekt', want: boolean): Promise<void> {
  await $.store.set(scope === 'chat' ? `chat:${await $.session.id()}` : await projectKey($), want)
  await refresh($)
}

async function refresh($: EngineInterface): Promise<Switches> {
  const chat = await $.store.get(`chat:${await $.session.id()}`)
  const now: Switches = {
    now: await isOn($),
    chat: typeof chat === 'boolean' ? chat : null,
    projekt: (await $.store.get(await projectKey($))) === true,
  }
  await update($, switches, () => now)
  return now
}

async function speak($: EngineInterface, text: string): Promise<void> {
  if (!text || !(await isOn($))) return
  lastSpokeAt = Date.now()
  // Erneut prüfen, falls in der Warteschlange inzwischen ausgeschaltet wurde.
  // Nacheinander sprechen, nicht durcheinander.
  queue = queue
    .then(async () => (await isOn($)) && $.process.run(['powershell', '-NoProfile', '-Command', SPEAK_PS], { stdin: text, timeoutMs: 420_000 }))
    .catch(err => $.ui.log(`vorlesen: ${String(err)}`, { to: 'debug' }))
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await refresh($)
    await $.command.register({ name: 'vorlesen', description: 'Vorlesen an/aus: /vorlesen an|aus (Chat), /vorlesen projekt an|aus (Projekt)' })
    return next(e)
  })

  on('command.run', { command: 'vorlesen' }, async ($, e) => {
    const { scope, on: want } = parseArgs(e.args)
    if (want !== undefined) await setSwitch($, scope, want)
    const { now, chat, projekt } = await refresh($)
    return {
      text:
        `Vorlesen ist hier ${now ? 'AN' : 'AUS'} (Chat: ${chat === null ? 'wie Projekt' : chat ? 'an' : 'aus'}, Projekt: ${projekt ? 'an' : 'aus'}).\n` +
        '/vorlesen an|aus = dieser Chat, /vorlesen projekt an|aus = alle Chats in diesem Ordner.',
    }
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    const { now, projekt } = await read($, switches)
    const { Box, Button, Text } = $.ui.resolve(e)
    return (
      <Box>
        <Text dimColor>{now ? '🔊 Vorlesen an ' : '🔇 Vorlesen aus '}</Text>
        <Button key="chat" label={now ? 'Ausschalten' : 'Einschalten'} onPress={() => setSwitch($, 'chat', !now)} />
        <Text> </Text>
        <Button key="projekt" label={projekt ? 'Projekt: an' : 'Projekt: aus'} onPress={() => setSwitch($, 'projekt', !projekt)} />
      </Box>
    )
  })

  on('turn.complete', async ($, e, next) => {
    const done = await next(e)
    if (e.agentId === undefined && e.reason === 'answer') void speak($, lastParagraph(e.answer))
    return done
  })

  on('tool.call', { tool: 'AskUserQuestion' }, async ($, e, next) => {
    void speak($, `Frage von Claude: ${e.questions.map(q => q.question).join(' ')}`)
    return next(e)
  })

  on('session.state', async ($, e, next) => {
    // Eine gerade vorgelesene Frage nicht gleich nochmal ansagen.
    if (e.status === 'waiting' && Date.now() - lastSpokeAt > 5000) {
      void speak($, e.waitingFor === 'permission prompt'
        ? 'Claude braucht deine Erlaubnis. Bitte im Chat klicken.'
        : 'Claude wartet auf dich.')
    }
    return next(e)
  })
}
