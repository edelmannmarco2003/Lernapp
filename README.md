# 🌱 Lerngarten

Eine fröhliche Lern-App im Comic-Stil: Lerne **1 Stunde** konzentriert und lass dabei eine Pflanze wachsen.
Fertige Pflanzen ziehen in dein **Gartenhaus** ein.

## So funktioniert's

1. Samen auswählen: Kaktus, Geldbaum, Glücksfeder, Strelitzie, Monstera, Glücksklee – oder 🎲 Überraschung.
2. **Los geht's!** drücken – der 60-Minuten-Timer startet.
3. Die Pflanze wächst in 5 Stufen: Samen → Keimling → Jungpflanze → kräftig → Prachtexemplar.
4. Nach einer Stunde kommt die Pflanze ins Gartenhaus (Sammelalbum + Regale + Statistik).

**Wichtig:** Schließt du die App oder wechselst länger als 10 Sekunden in eine andere App,
wird der Timer abgebrochen und die Pflanze verwelkt (sie landet auf dem Komposthaufen).
Während der Lernzeit bleibt der Bildschirm automatisch an (sofern der Browser das unterstützt).

## Starten

Einfach `index.html` im Browser öffnen – fertig. Es wird nichts installiert, alle Daten bleiben lokal im Browser.

Für die Nutzung am Handy (als App auf dem Homescreen) die Dateien über einen Webserver bereitstellen,
z. B. mit GitHub Pages, und dann im Browser „Zum Startbildschirm hinzufügen" wählen.

Lokal testen:

```bash
python3 -m http.server 8000
```

Dann <http://localhost:8000> öffnen.

**Test-Modus:** Mit `?test` am Ende der Adresse (z. B. `index.html?test`) dauert eine Session nur 1 Minute.

## Dateien

| Datei | Inhalt |
| --- | --- |
| `index.html` | Aufbau der Seiten (Lernen + Gartenhaus) |
| `css/style.css` | Comic-Design |
| `js/plants.js` | Alle Pflanzen als SVG-Zeichnungen in 5 Wachstumsstufen |
| `js/app.js` | Timer, Abbruch beim Verlassen, Gartenhaus, Speicherung |
| `sw.js`, `manifest.webmanifest` | App-Installation & Offline-Nutzung |
