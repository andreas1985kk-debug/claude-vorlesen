import type { EngineInterface, Register } from 'claude-code'

const VOICE = 'de-DE-KatjaNeural'
// Edge-Stimme (kostenlos, braucht Internet); ohne Internet die Windows-Stimme.
const SPEAK_PS = `
$t=[Console]::In.ReadToEnd(); $d=$env:TEMP; $txt="$d\\claude-vorlesen.txt"; $mp3="$d\\claude-vorlesen.mp3"
[IO.File]::WriteAllText($txt,$t)
& "$env:USERPROFILE\\.local\\bin\\edge-tts.exe" --voice ${VOICE} --file $txt --write-media $mp3 2>$null
if($LASTEXITCODE -eq 0){Add-Type -AssemblyName PresentationCore; $p=New-Object System.Windows.Media.MediaPlayer; $p.Open([uri]$mp3); $p.Play(); $i=0; while(-not $p.NaturalDuration.HasTimeSpan -and $i -lt 50){Start-Sleep -m 100; $i++}; if($p.NaturalDuration.HasTimeSpan){Start-Sleep -m ([int]$p.NaturalDuration.TimeSpan.TotalMilliseconds+300)}; $p.Close()}
else{Add-Type -AssemblyName System.Speech; (New-Object System.Speech.Synthesis.SpeechSynthesizer).Speak($t)}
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

// Chat-Schalter schlägt Projekt-Schalter; ohne beides: aus.
// shortcut: Chat-Schalter bleiben gespeichert (je ein paar Bytes), damit ein fortgesetzter Chat sie behält.
async function isOn($: EngineInterface): Promise<boolean> {
  const chat = await $.store.get(`chat:${await $.session.id()}`)
  if (typeof chat === 'boolean') return chat
  return (await $.store.get(`projekt:${await $.session.cwd()}`)) === true
}

export function parseArgs(args: string): { scope: 'chat' | 'projekt'; on?: boolean } {
  const words = args.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const scope = words[0] === 'projekt' ? 'projekt' : 'chat'
  const word = words.at(-1)
  return { scope, on: word === 'an' ? true : word === 'aus' ? false : undefined }
}

async function speak($: EngineInterface, text: string): Promise<void> {
  if (!text || !(await isOn($))) return
  lastSpokeAt = Date.now()
  // Nacheinander sprechen, nicht durcheinander.
  queue = queue
    .then(() => $.process.run(['powershell', '-NoProfile', '-Command', SPEAK_PS], { stdin: text, timeoutMs: 180_000 }))
    .catch(err => $.ui.log(`vorlesen: ${String(err)}`, { to: 'debug' }))
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'vorlesen', description: 'Vorlesen an/aus: /vorlesen an|aus (Chat), /vorlesen projekt an|aus (Projekt)' })
    return next(e)
  })

  on('command.run', { command: 'vorlesen' }, async ($, e) => {
    const { scope, on: want } = parseArgs(e.args)
    const key = scope === 'chat' ? `chat:${await $.session.id()}` : `projekt:${await $.session.cwd()}`
    if (want !== undefined) await $.store.set(key, want)
    const chat = await $.store.get(`chat:${await $.session.id()}`)
    const projekt = (await $.store.get(`projekt:${await $.session.cwd()}`)) === true
    const now = await isOn($)
    return {
      text:
        `Vorlesen ist hier ${now ? 'AN' : 'AUS'} (Chat: ${typeof chat === 'boolean' ? (chat ? 'an' : 'aus') : 'wie Projekt'}, Projekt: ${projekt ? 'an' : 'aus'}).\n` +
        '/vorlesen an|aus = dieser Chat, /vorlesen projekt an|aus = alle Chats in diesem Ordner.',
    }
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
