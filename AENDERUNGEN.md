# Änderungen in diesem Fork

Diese Datei beschreibt, was in diesem Fork gegenüber dem ursprünglichen Stand (Commit `cb02331`) geändert
wurde und warum. Die Nummern V1 bis V12 stammen aus dem Testbericht vom 21.12.2026. Ü1 bis Ü4 stammen aus der
Untersuchung, was für die Übertragung auf andere Gemeinden fehlt. Ü5 behebt einen Fehler aus dem ersten Test danach.

## Daten und Aussagen

### V1: Die Datenabdeckung beschreibt jetzt den Leerstand

- **Geändert:** `abdeckung` ist der Anteil der Einwohner, in deren 100-m-Quadrat der Zensus einen
  Leerstandswert nennt. Angepasst sind die Daten und beide Skripte, die sie erzeugen.
- **Grund:** Der Infotext versprach das bereits, gerechnet wurde aber mit der Wohnfläche. So wirkten die
  Leerstandswerte viel sicherer, als sie sind: Ochtmissen stand bei 95 %, tatsächlich sind es 4 %. In der
  Altstadt waren es 99 % statt 44 %.
- **Dateien:** `src/data/stadtteile.json`, `scripts/prepare_data.py`, `scripts/build_municipality.py`

### V2: Dünn belegte Leerstandswerte gelten als „unsicher“

- **Geändert:** Unter 20 % Abdeckung steht „unsicher“ am Wert, und er löst keine Maßnahmen mehr aus. Auf der
  Karte sind Treffer, die nur auf einem solchen Stadtteilwert beruhen, heller und in der Legende erklärt.
- **Grund:** Einzelne Quadrate standen für ganze Stadtteile. Betroffen sind 9 der 17 Stadtteile: Oedeme,
  Rettmer, Häcklingen, Bockelsberg, Weststadt, Ochtmissen, Goseburg-Zeltberg, Ebensberg und Lüne-Moorfeld.
  Wilschenbruch hat gar keinen Leerstandswert.
- **Dateien:** `src/lib/radar.ts` (`MIN_VACANCY_COVERAGE`), `src/routes/index.tsx`, `src/components/RadarMap.tsx`

### V3: Die amtliche Leerstandsquote steht daneben

- **Geändert:** Sobald Leerstand angezeigt wird, nennt ein Hinweis die amtliche Quote von 3,5 % und den
  Durchschnitt der App von 11,4 %, mit Link zur Tabelle. Die Quellenseite erklärt die Grenzen der Daten.
- **Grund:** Der App-Wert ist etwa dreimal so hoch wie der amtliche. Vermutlich fehlt der Wert meist dort, wo
  wenig oder nichts leer steht. Ohne den Vergleich liest man die Karte falsch.
- **Quelle:** [Landesamt für Statistik Niedersachsen, Zensus 2022](https://www.statistik.niedersachsen.de/zensus2022/zensus-2022-in-niedersachsen-tabellen-233269.html):
  3,52 %, 1.491 leere Wohnungen, Stichtag 15.05.2022.
- **Dateien:** `src/data/stadt.json` (`officialVacancy`), `src/routes/index.tsx`, `src/routes/quellen.tsx`

### V5: Der Text zur Analyse erscheint nur, wo sie zutrifft

- **Geändert:** Der Maßnahmentext einer Analyse erscheint nur, wenn mindestens 10 % der Einwohner des
  Stadtteils in passenden Blöcken leben. Bei Leerstandsanalysen muss der Wert zudem belastbar sein. Sonst sagt
  die App, dass die Analyse hier nicht zutrifft oder Daten fehlen.
- **Grund:** Vorher stand derselbe Text bei jedem Stadtteil, auch bei Wilschenbruch ohne Leerstandswert.
- **Ergebnis:** „Leerstand bei schlechter Versorgung“ gilt für Kaltenmoor. „Viel Fläche, ältere Bewohner“ gilt
  für Häcklingen, Wilschenbruch, Ochtmissen, Goseburg-Zeltberg und Ebensberg. „Wohn- und Gewerbeleerstand“ gilt
  für die Altstadt.
- **Dateien:** `src/lib/radar.ts` (`analysisApplies`, `MIN_ANALYSIS_SHARE`), `src/routes/index.tsx`

### V8: Eine gemeinsame Schwelle für „knapp“

- **Geändert:** Kurztext und Maßnahmen nennen Wohnfläche ab 7 % unter dem Schnitt „knapp“.
- **Grund:** Zwei verschiedene Schwellen führten dazu, dass sich Text und Maßnahmen widersprechen konnten.
- **Dateien:** `src/lib/radar.ts` (`SCARCE_PCT`), `src/lib/recommendations.ts`

## Karte „Zukünftige Entwicklung“

### V6: Geschätzte Blöcke sind erkennbar

- **Geändert:** Blöcke, bei denen ein Stadtteilwert einspringt, sind schraffiert. Die Zusammenfassung nennt ihre
  Zahl.
- **Grund:** Mit den Standardwerten sind alle 10 grünen Blöcke geschätzt, das war nicht zu sehen.
- **Dateien:** `src/components/FutureDevelopmentMap.tsx`, `src/components/FutureDevelopmentPlans.tsx`,
  `src/lib/future.ts`

### V7: Der Stadtrand folgt der Stadtgrenze

- **Geändert:** Als Rand zählt nur, was an Flächen außerhalb der Stadtgrenze liegt. Empfehlungen unter 1 ha
  entfallen.
- **Grund:** Vorher galt jede Lücke im Raster als Rand, auch mitten in der Stadt. Es sind jetzt 36 statt 90
  Randblöcke. Kreideberg wird nicht mehr zur Erweiterung nach außen empfohlen, es bleiben Weststadt (32 ha) und
  Neu Hagen (5 ha).
- **Dateien:** `src/lib/future.ts`

## Bedienung

### V9: Handy

- **Geändert:** Auf schmalen Bildschirmen stehen die Legenden unter den Karten. Antippen öffnet die Angaben zu
  einem Block, und sie bleiben bis zum nächsten Tippen offen. Der Hinweistext nennt das Antippen.
- **Grund:** Die Legenden verdeckten die Karte. Die Angaben schlossen sich in der Handy-Simulation sofort wieder.
- **Dateien:** `src/lib/map-tooltip.ts` (neu), beide Karten, `src/routes/index.tsx`

### V10: Barrierefreiheit und Legende

- **Geändert:** Die drei Regler haben Namen für Vorleseprogramme. „keine Angabe“ steht mit eigener Farbe in der
  Legende.
- **Grund:** Regler ohne Namen sind mit einem Vorleseprogramm nicht nutzbar, und Grau war nicht erklärt.
- **Dateien:** `src/components/ui/slider.tsx`, `src/routes/index.tsx`

### V11: Kleinere Fehler

| Geändert                                                                                                  | Grund                                                                                               |
| --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| „Zurücksetzen“ löscht auch die Häkchen bei Supermarkt, Arzt usw.                                          | Die Punkte blieben auf der Karte.                                                                   |
| Das Auswahlfeld zeigt den Schwellenwert der Analyse, und er bleibt beim Umschalten gleich.                | Es galten 10 %, angezeigt wurden 14 %, und nach dem Umschalten galten 14 %.                         |
| Der Text zum Gewerbeleerstand nennt 250 m (Quadrat) und 400 m (Block).                                    | Er nannte nur 250 m, gerechnet wird je nach Ansicht mit beidem.                                     |
| Die Zeile „E, G, E/G“ in der Rangliste ist weg.                                                           | Sie war nirgends erklärt.                                                                           |
| Die Quellenseite nennt den Anteil der Einwohner mit Leerstandswert richtig (21 %).                        | Die alte Angabe von 74 % zählte ganze 500-m-Blöcke, auch wenn nur ein Quadrat darin einen Wert hat. |
| Fehlender Punkt in einem Infotext ergänzt.                                                                | Tippfehler.                                                                                         |
| Fehlerseiten und Seitentitel folgen der gewählten Sprache.                                                | Die Fehlerseite war immer englisch, der Titel immer deutsch.                                        |
| Analyse und Stadtteil stehen in der Adresse, z. B. `/?stadtteil=Altstadt&analyse=wohn-gewerbe-leerstand`. | Beim Neuladen ging die Auswahl verloren, und man konnte sie nicht verschicken.                      |
| Das Fenster „Gemeinde wechseln“ ist auf Deutsch verfügbar.                                                | Es war auch in der deutschen Oberfläche englisch.                                                   |

## Andere Gemeinden

### Ü1: Die amtliche Leerstandsquote kommt automatisch

- **Geändert:** Beim Bau einer Gemeinde lädt das Skript die Leerstandsquote und die Einwohnerzahl aus den
  Zensus-Tabellen des Statistischen Bundesamts. Die Quote erscheint wie bei Lüneburg neben dem App-Wert.
- **Grund:** Bisher musste sie jemand von Hand eintragen, sonst fehlte der Vergleich. In allen 8 geprüften
  Gemeinden lagen die App-Werte zu hoch, um das 1,3- bis 3,9-Fache.
- **Grenze:** Das behebt nicht, dass die App-Werte zu hoch sind, es macht es nur sichtbar. Lüneburgs eigene
  Daten bleiben unverändert.
- **Quelle:** [Statistisches Bundesamt, Zensus 2022](https://www.destatis.de/DE/Themen/Gesellschaft-Umwelt/Bevoelkerung/Zensus2022/_publikationen.html),
  Regionaltabellen „Gebäude und Wohnungen“ und „Bevölkerung“, Stichtag 15.05.2022.
- **Dateien:** `scripts/build_municipality.py` (`official_value`)

### Ü2: Fehlende Python-Pakete werden klar benannt

- **Geändert:** Alle nötigen Pakete stehen in `scripts/requirements.txt` und lassen sich mit einem Befehl
  installieren: `python -m pip install -r scripts/requirements.txt`. Fehlt eines, zeigt „Gemeinde wechseln“
  genau diesen Befehl. OpenStreetMap wird nur noch genannt, wenn es wirklich nicht antwortet.
- **Grund:** Bei der Suche nach Kirchentellinsfurt fehlte `numpy`, die Meldung verwies aber auf OpenStreetMap.
- **Dateien:** `scripts/requirements.txt` und `scripts/builder_common.py` (neu), `scripts/build_municipality.py`,
  `scripts/dataset_wizard.py`

### Ü3: Nach dem Bau wird geprüft, ob die Zahlen plausibel sind

- **Geändert:** Das Skript vergleicht Einwohner und Leerstand mit den amtlichen Zahlen und meldet unsichere
  Leerstandswerte, fehlende Stadtteilgrenzen und fehlende Datensätze. Die Hinweise stehen in „Gemeinde
  wechseln“ und oben im Dashboard unter „Hinweise zu den Daten“. Sie brechen den Bau nicht ab.
- **Grund:** Die bisherige Prüfung sieht nur den Aufbau der Dateien. Kirchentellinsfurt bestand sie vollständig,
  obwohl die App 14,5 % statt 3,7 % Leerstand auswies und mehrere Datensätze fehlten.
- **Dateien:** `scripts/build_municipality.py` (`plausibility`), `scripts/dataset_wizard.py`,
  `src/routes/index.tsx`, `src/lib/radar.ts`, `src/lib/i18n.tsx`

### Ü4: Keine Erweiterungsempfehlung ohne Ausschlussflächen

- **Geändert:** Fehlen Landnutzung, Schutzgebiete oder Hochwasserflächen, empfiehlt die App keine Richtung für
  die Stadterweiterung und nennt stattdessen, was fehlt. Die roten Umrandungen auf der Karte entfallen.
- **Grund:** Im Test empfahl die App 9 ha in Kirchentellinsfurt, obwohl Wald und Schutzgebiete nicht abgezogen
  waren. Der Hinweis dazu stand nur auf der Quellenseite.
- **Ergebnis:** Für Lüneburg ändert sich nichts, dort liegen alle drei Datensätze vor.
- **Dateien:** `src/lib/future.ts` (`missingExclusions`), `src/components/FutureDevelopmentPlans.tsx`

### Ü5: Die Suche verwechselt Kennungen nicht mehr

- **Geändert:** „Gemeinde wechseln“ übergibt ausdrücklich, ob eine Nummer die OpenStreetMap-Kennung oder der
  amtliche Gemeindeschlüssel ist. Auch der Bau nutzt jetzt genau die Gemeinde, die in der Suche gewählt wurde.
- **Grund:** Bisher galt jede 7- bis 8-stellige Zahl als Gemeindeschlüssel. Kirchentellinsfurt hat die
  OpenStreetMap-Kennung 2796987, deshalb brach die Suche mit „No municipality with AGS 02796987“ ab. Betroffen
  waren alle Gemeinden mit 7- oder 8-stelliger Kennung.
- **Dateien:** `scripts/dataset_wizard.py` (`municipality_args`), `scripts/build_municipality.py`

## Technik

### V4: Vite aktualisiert, Start nur für den eigenen Computer

- **Geändert:** Vite 8.1.7 statt 8.1.5. `npm run dev` ist nur noch unter `127.0.0.1` erreichbar, außer in der
  Lovable-Umgebung.
- **Grund:** Für 8.1.5 meldet `npm audit` eine kritische Lücke, und der Server war aus dem ganzen Netzwerk
  erreichbar.
- **Dateien:** `package.json`, `bun.lock`, `vite.config.ts`

### V12: Aufgeräumt

- **Geändert:** Die ungenutzten Pakete `zod` und `osmtogeojson` sind entfernt. Der Code ist einheitlich
  formatiert, in einem eigenen Commit ohne inhaltliche Änderung.
- **Grund:** Beide Pakete brachten bekannte Lücken mit. 416 Formatierungsmeldungen verdeckten echte Hinweise.

### Tests

Neu sind Tests für Abdeckung, unsichere Werte, Analysen, Stadtrand und geschätzte Blöcke. Mit Ü1 bis Ü4
sind es 52 statt 39 Tests (`src/test/reliability.test.ts`, `future.test.ts`, `city-contract.test.ts`). Dazu kommen
11 Tests für das Bau-Skript (`python scripts/test_builder.py`).

## Festgelegte Schwellen

Diese Werte sind Setzungen, keine amtlichen Grenzen. Jeder lässt sich an einer Stelle ändern.

| Wert | Bedeutung                                                                         | Stelle                                                  |
| ---- | --------------------------------------------------------------------------------- | ------------------------------------------------------- |
| 20 % | Mindestabdeckung für einen belastbaren Leerstand                                  | `MIN_VACANCY_COVERAGE` in `src/lib/radar.ts`            |
| 10 % | Mindestanteil der Einwohner, damit eine Analyse gilt                              | `MIN_ANALYSIS_SHARE` in `src/lib/radar.ts`              |
| 7 %  | Ab dieser Abweichung nach unten gilt Wohnfläche als knapp                         | `SCARCE_PCT` in `src/lib/radar.ts`                      |
| 5 %  | Ab dieser Abweichung der Einwohnerzahl gibt es einen Hinweis                      | `MAX_RESIDENT_GAP` in `scripts/build_municipality.py`   |
| 1,5  | Ab diesem Faktor zwischen App-Leerstand und amtlicher Quote gibt es einen Hinweis | `MAX_VACANCY_FACTOR` in `scripts/build_municipality.py` |
| 1 ha | Mindestfläche für eine Empfehlung am Stadtrand                                    | `MIN_EDGE_HA` in `src/lib/future.ts`                    |

## Offen und bekannte Grenzen

- Die Leerstandswerte im 100-m-Raster sind auch in anderen Gemeinden meist deutlich zu hoch. Die Berechnung selbst
  ist unverändert.
- Im Fenster „Gemeinde wechseln“ bleiben das Protokoll und einige Detailangaben englisch.
- `npm audit` meldet noch zwei Pakete, die nur für Tests gebraucht werden (`jsdom`, `parse5`). Die App selbst hat
  keine gemeldeten Lücken. Das Update wäre ein großer Versionssprung.
- Der Neubau einer anderen Gemeinde ist nur teilweise getestet: Kirchentellinsfurt mit Zensus, amtlichen Zahlen und
  Hochwasser. Die Abfragen bei OpenStreetMap und dem Bundesamt für Naturschutz waren aus der Testumgebung nicht
  erreichbar.
- Nicht getestet: Windows, Firefox, Safari und ein echtes Handy.
- Die Formatierung berührt viele Zeilen. Spätere Übernahmen aus dem Original-Repository können deshalb Konflikte
  auslösen.
