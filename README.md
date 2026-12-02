# 🌱 Lerngarten

Eine fröhliche Lern-App im Comic-Stil: Lerne konzentriert und lass dabei eine Pflanze wachsen.
Fertige Pflanzen ziehen in dein **Gartenhaus** ein, und mit verdienten Münzen kaufst du ihnen neue Töpfe.

**App öffnen:** <https://edelmannmarco2003.github.io/Lernapp/> (sobald GitHub Pages aktiviert ist)

## So funktioniert's

1. **Lernzeit wählen** mit − / +: 10, 15, 20, 25, 30, 45, 60, 75, 90 oder 120 Minuten.
2. **Samen auswählen** – oder 🎲 Zufall. Es gibt 14 Pflanzen: Kaktus, Geldbaum, Glücksfeder, Strelitzie,
   Monstera, Glücksklee, Aloe Vera, Bogenhanf, Orchidee, Tulpe, Lavendel, Venusfliegenfalle, Glücksbambus und Bonsai.
   Pflanzen, die du noch nicht gesammelt hast, sind nur als graue Silhouette mit „???" zu sehen.
   Sie wachsen auch grau – erst wenn du sie fertig hast, siehst du sie in Farbe.
3. **Los geht's!** – die Pflanze wächst in 5 Stufen: Samen → Keimling → Jungpflanze → kräftig → Prachtexemplar.
4. Geschafft? Die Pflanze kommt ins **Gartenhaus** und du bekommst **🪙 1 Münze pro Minute**
   (+25 Bonus für jede neu entdeckte Art).
5. Im **Laden** kaufst du Töpfe (Minze, Himmelblau, Rosa Tupfen, Matrose, Holzkübel, Porzellan, Marienkäfer,
   Wassermelone, Regenbogen, Goldtopf, Galaxie). Im Gartenhaus tippst du eine Pflanze an, um ihr einen Topf zu geben.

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

**Test-Modus:** Mit `?test` am Ende der Adresse (z. B. `index.html?test`) dauert jede Minute nur 1 Sekunde.
Achtung: Im Test-Modus verdiente Münzen und Pflanzen werden genauso gespeichert.

## Dateien

| Datei | Inhalt |
| --- | --- |
| `index.html` | Aufbau der Seiten (Lernen + Gartenhaus) |
| `css/style.css` | Comic-Design |
| `js/plants.js` | Alle Pflanzen als SVG-Zeichnungen in 5 Wachstumsstufen |
| `js/app.js` | Timer, Abbruch beim Verlassen, Gartenhaus, Speicherung |
| `sw.js`, `manifest.webmanifest` | App-Installation & Offline-Nutzung |
