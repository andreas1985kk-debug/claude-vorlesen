# vorlesen – Claude Code liest dir vor

Ein Mod für Claude Code (Windows). Er liest dir vor, wenn Claude fertig ist, dir eine Frage stellt oder eine Erlaubnis braucht – praktisch, wenn du gerade in einem anderen Fenster bist.

- **Antwort fertig:** der letzte Absatz der Antwort (dort steht meist die Frage), ohne Code
- **Auswahlfrage:** die Frage selbst
- **Erlaubnis nötig:** „Claude braucht deine Erlaubnis. Bitte im Chat klicken.“
- **Wartet sonst:** „Claude wartet auf dich.“

Stimme: kostenlose Microsoft-Edge-Stimme `de-DE-KatjaNeural` über [edge-tts](https://github.com/rany2/edge-tts). Ohne Internet spricht die eingebaute Windows-Stimme.

## Installation (Windows)

### Schritt 1: Stimme installieren (einmalig)

Der Mod braucht das kostenlose Programm `edge-tts`. Am einfachsten mit [uv](https://docs.astral.sh/uv/).

1. PowerShell öffnen (Startmenü → „PowerShell“ eingeben → Enter).
2. Falls uv noch fehlt, installieren:

   ```powershell
   powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
   ```

   Danach PowerShell schließen und neu öffnen.
3. edge-tts installieren:

   ```powershell
   uv tool install edge-tts
   ```
4. Prüfen: Dieser Befehl erzeugt eine kleine Sprachdatei. Kommt keine Fehlermeldung, passt alles.

   ```powershell
   edge-tts --voice de-DE-KatjaNeural --text "Hallo" --write-media $env:TEMP\test.mp3
   ```

(`pip install edge-tts` oder `pipx install edge-tts` gehen auch, solange `edge-tts` danach im Terminal gefunden wird.)

### Schritt 2: Mod installieren

**Weg A – Terminal (am zuverlässigsten).** In PowerShell:

```powershell
claude plugin install vorlesen --marketplace andreas1985kk-debug/claude-vorlesen
```

Bei der Frage „Add marketplace?“ mit `y` bestätigen, dann den Bereich **user** wählen (gilt dann für alle Projekte).

**Weg B – in einer Claude-Code-Sitzung im Terminal** (`claude` starten), am Prompt:

```
/plugin install vorlesen --marketplace andreas1985kk-debug/claude-vorlesen
```

**Weg C – Claude Desktop-App (Code-Tab).** Dort läuft `/plugin` nicht. Stattdessen:
auf **+** neben dem Eingabefeld klicken → **Plugins** → **Add marketplace** → `andreas1985kk-debug/claude-vorlesen` eingeben → beim Plugin **vorlesen** auf **Add plugin**.

### Schritt 3: Neue Sitzung starten

Ein installierter Mod lädt in jeder **neuen** Sitzung. Danach steht er in der Plugin-Liste (Terminal: `claude plugin list`, Desktop: **+** → **Plugins**).

### Schritt 4: Einschalten

Das Vorlesen ist standardmäßig **aus**. Über dem Eingabefeld steht eine kleine Leiste:

`🔇 Vorlesen aus  [Einschalten]  [Projekt: aus]`

- **Einschalten / Ausschalten** – nur für diesen Chat
- **Projekt: an / aus** – für alle Chats in diesem Ordner

Oder im Chat eintippen: `/vorlesen an`

### Entfernen

```powershell
claude plugin uninstall vorlesen
```

## Benutzen

Standardmäßig ist das Vorlesen **aus**. Schalten geht über die Leiste über dem Eingabefeld oder per Befehl:

- `/vorlesen an` / `/vorlesen aus` – nur dieser Chat
- `/vorlesen projekt an` / `/vorlesen projekt aus` – alle Chats in diesem Projektordner
- `/vorlesen` – zeigt, was gerade gilt

Der Chat-Schalter hat Vorrang vor dem Projekt-Schalter. Ein Chat in einem eigenen Arbeitszweig (Worktree) zählt als eigener Ordner, also als eigenes Projekt.

## Hinweis

- **Datenschutz:** Der vorgelesene Text (der letzte Absatz von Claudes Antwort) wird zur Umwandlung in Sprache an Microsoft gesendet. In Projekten mit vertraulichen Daten besser aus lassen.
- edge-tts nutzt den inoffiziellen Vorlese-Dienst von Microsoft Edge. Fällt der weg oder fehlt Internet, spricht automatisch die eingebaute Windows-Stimme.
- Sind mehrere Chats gleichzeitig fertig, wird nacheinander vorgelesen, nie durcheinander.
- Läuft nur unter Windows.
