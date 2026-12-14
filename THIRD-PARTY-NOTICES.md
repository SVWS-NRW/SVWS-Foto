# Drittlizenzen

SVWS Foto steht unter der [BSD-3-Clause-Lizenz](LICENSE). Das Programm enthält und nutzt die folgenden Werke Dritter.

## Mitgelieferte Dateien

| Bestandteil | Herkunft | Lizenz |
|---|---|---|
| BlazeFace-Modell `vendor/mediapipe/blaze_face_short_range.tflite` (Gesichtserkennung) | Google, MediaPipe Model Zoo | Apache-2.0 |
| MediaPipe-Tasks-Vision-WASM (Laufzeit der Gesichtserkennung, beim Bauen aus dem npm-Paket `@mediapipe/tasks-vision` nach `public/mediapipe/` kopiert) | Google, MediaPipe | Apache-2.0 |

Der Text der Apache License 2.0 steht unter <https://www.apache.org/licenses/LICENSE-2.0>. Beide Dateien werden unverändert ausgeliefert und laufen vollständig offline.

## Laufzeit-Abhängigkeiten (npm)

Pakete, die Vite in die Oberfläche (`dist/`) bündelt — sie stehen in `package.json` unter
`devDependencies`, weil die Desktop-App kein `node_modules` mitliefert. Stand der Versionen im
`package-lock.json` bei Erstellung dieser Liste:

| Paket | Version | Lizenz |
|---|---|---|
| `@mediapipe/tasks-vision` | 0.10.35 | Apache-2.0 |
| `@primevue/themes` | 4.5.4 | MIT |
| `dompurify` | 3.4.17 | MPL-2.0 oder Apache-2.0 (siehe Hinweis) |
| `fflate` | 0.8.3 | MIT |
| `marked` | 18.1.2 | MIT |
| `pinia` | 3.0.4 | MIT |
| `primeicons` | 7.0.0 | MIT |
| `primevue` | 4.5.5 | MIT |
| `vue` | 3.5.39 | MIT |
| `vue-advanced-cropper` | 2.8.9 | MIT |
| `vue-router` | 5.1.0 | MIT |

Die übrigen, indirekt eingebundenen Pakete stehen unter MIT, ISC, BSD-2-Clause oder BSD-3-Clause.

**Hinweis zu `dompurify`:** Das Paket ist doppelt lizenziert (MPL-2.0 oder Apache-2.0). SVWS Foto nutzt es unverändert unter den Bedingungen der Apache License 2.0; die MPL-2.0 (schwaches Copyleft) kommt damit nicht zur Anwendung. Es gibt keine Abhängigkeit mit starkem Copyleft (GPL, AGPL).

Die Lizenztexte der Pakete liegen in deren Verzeichnissen unter `node_modules/` und in den jeweiligen Projekt-Repositories.
