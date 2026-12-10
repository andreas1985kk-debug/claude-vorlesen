# vorlesen – Claude Code liest dir vor

Ein Mod für Claude Code (Windows). Er liest dir vor, wenn Claude fertig ist, dir eine Frage stellt oder eine Erlaubnis braucht – praktisch, wenn du gerade in einem anderen Fenster bist.

- **Antwort fertig:** der letzte Absatz der Antwort (dort steht meist die Frage), ohne Code
- **Auswahlfrage:** die Frage selbst
- **Erlaubnis nötig:** „Claude braucht deine Erlaubnis. Bitte im Chat klicken.“
- **Wartet sonst:** „Claude wartet auf dich.“

Stimme: kostenlose Microsoft-Edge-Stimme `de-DE-KatjaNeural` über [edge-tts](https://github.com/rany2/edge-tts). Ohne Internet spricht die eingebaute Windows-Stimme.

## Einrichten

1. edge-tts installieren (z. B. mit [uv](https://docs.astral.sh/uv/)), sodass es unter `%USERPROFILE%\.local\bin\edge-tts.exe` liegt:

   ```
   uv tool install edge-tts
   ```

2. Mod installieren, am Prompt einer Claude-Code-Sitzung im Terminal:

   ```
   /plugin install vorlesen --marketplace andreas1985kk-debug/claude-vorlesen
   ```

   Danach `y`, um den Marketplace hinzuzufügen, dann einen Bereich (scope) wählen.

   Aus einer Shell:

   ```
   claude plugin install vorlesen --marketplace andreas1985kk-debug/claude-vorlesen
   ```

   In der Desktop-App, wo `/plugin` nicht läuft: auf **+** neben dem Eingabefeld klicken, dann **Plugins**, **Add marketplace** mit `andreas1985kk-debug/claude-vorlesen`, dann **Add plugin**.

## Benutzen

Standardmäßig ist das Vorlesen **aus**.

- `/vorlesen an` / `/vorlesen aus` – nur dieser Chat
- `/vorlesen projekt an` / `/vorlesen projekt aus` – alle Chats in diesem Projektordner
- `/vorlesen` – zeigt, was gerade gilt

Der Chat-Schalter hat Vorrang vor dem Projekt-Schalter.

## Hinweis

edge-tts nutzt den inoffiziellen Vorlese-Dienst von Microsoft Edge. Fällt der weg, wird automatisch die Windows-Stimme benutzt.
