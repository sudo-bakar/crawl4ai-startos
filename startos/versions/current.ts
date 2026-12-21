import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.9.6:0',
  releaseNotes: {
    en_US: `Updated Crawl4AI to 0.9.6, including the 0.9.5 and 0.9.6 security releases.

**Security**

- 0.9.5 and 0.9.6 close 17 coordinated-disclosure advisories, including SSRF paths, ReDoS through caller-supplied regexes, request-size limit bypasses, and a monitor memory leak.
- Browser contexts are now partitioned by authenticated principal. This package uses one operator token, so all clients remain in one partition.

**Shared volumes**

- Crawl4AI can now write screenshot and PDF artifacts to a shared volume you grant it read/write access to, selected with the new **Set Output Volume** action. Artifacts go in a \`crawl4ai\` folder on the volume and keep the one-hour expiry.
- If the selected volume is unavailable, no longer granted, only read-only, or its \`crawl4ai\` folder cannot be used, Crawl4AI falls back to its package volume and the **Shared Output Volume** health check reports it.

**Changes**

- Some request bodies that use caller-supplied regexes, JavaScript \`wait_for\`, \`browser_mode\`, or unknown Markdown options are now rejected; screenshot waits are capped.
- MCP over WebSocket now works.
- Monitor reads now require the admin token. The package's API token is admin.
- Deep crawling remains off; it requires an upstream opt-in this package does not expose.

Existing API tokens, artifacts, and settings need no action. [Full changelog](https://github.com/unclecode/crawl4ai/blob/v0.9.6/CHANGELOG.md)`,
    es_ES: `Se actualizó Crawl4AI a 0.9.6, incluidas las versiones de seguridad 0.9.5 y 0.9.6.

**Seguridad**

- 0.9.5 y 0.9.6 cierran 17 avisos divulgados de forma coordinada, entre ellos rutas SSRF, ReDoS mediante expresiones regulares proporcionadas por el cliente, omisiones en los límites de tamaño de las solicitudes y una fuga de memoria en el monitor.
- Los contextos del navegador ahora se dividen por principal autenticado. Este paquete usa un único token de operador, por lo que todos los clientes permanecen en una sola partición.

**Volúmenes compartidos**

- Ahora Crawl4AI puede escribir capturas de pantalla y PDF en un volumen compartido al que le concedas acceso de lectura/escritura, seleccionado con la nueva acción **Establecer volumen de salida**. Los artefactos se guardan en una carpeta \`crawl4ai\` del volumen y conservan la caducidad de una hora.
- Si el volumen seleccionado no está disponible, ya no está concedido, es de solo lectura o su carpeta \`crawl4ai\` no se puede usar, Crawl4AI usa el volumen del paquete y la comprobación de estado **Volumen de salida compartido** lo informa.

**Cambios**

- Ahora se rechazan algunas solicitudes que usan expresiones regulares del cliente, \`wait_for\` con JavaScript, \`browser_mode\` u opciones desconocidas de Markdown; las esperas de captura de pantalla tienen un límite.
- MCP por WebSocket ahora funciona.
- La lectura del monitor ahora requiere el token de administrador. El token de API del paquete es de administrador.
- El rastreo profundo sigue desactivado; requiere una opción de upstream que este paquete no expone.

Los tokens, artefactos y ajustes existentes no necesitan cambios. [Registro de cambios completo](https://github.com/unclecode/crawl4ai/blob/v0.9.6/CHANGELOG.md)`,
    de_DE: `Crawl4AI wurde auf 0.9.6 aktualisiert, einschließlich der Sicherheitsversionen 0.9.5 und 0.9.6.

**Sicherheit**

- 0.9.5 und 0.9.6 schließen 17 koordiniert gemeldete Sicherheitslücken, darunter SSRF-Pfade, ReDoS durch vom Client bereitgestellte reguläre Ausdrücke, Umgehungen der Größenbeschränkung für Anfragen und ein Speicherleck im Monitor.
- Browser-Kontexte werden jetzt nach authentifiziertem Principal getrennt. Dieses Paket verwendet ein einziges Operator-Token, sodass alle Clients in einer Partition bleiben.

**Gemeinsame Volumes**

- Crawl4AI kann Screenshots und PDFs jetzt in einem gemeinsamen Volume speichern, für das du Lese-/Schreibzugriff erteilst; ausgewählt wird es über die neue Aktion **Ausgabevolumen festlegen**. Artefakte landen im Ordner \`crawl4ai\` des Volumes und behalten die Ablaufzeit von einer Stunde.
- Ist das ausgewählte Volume nicht verfügbar, nicht mehr freigegeben, nur schreibgeschützt oder kann sein Ordner \`crawl4ai\` nicht verwendet werden, verwendet Crawl4AI das Paketvolume und die Statusprüfung **Gemeinsames Ausgabevolumen** meldet dies.

**Änderungen**

- Einige Anfragen mit vom Client bereitgestellten regulären Ausdrücken, JavaScript-\`wait_for\`, \`browser_mode\` oder unbekannten Markdown-Optionen werden jetzt abgelehnt; Wartezeiten für Screenshots sind begrenzt.
- MCP über WebSocket funktioniert jetzt.
- Das Lesen des Monitors erfordert jetzt das Admin-Token. Das API-Token des Pakets hat Admin-Rechte.
- Deep Crawling bleibt deaktiviert; es erfordert eine Upstream-Option, die dieses Paket nicht bereitstellt.

Vorhandene API-Token, Artefakte und Einstellungen müssen nicht geändert werden. [Vollständiges Changelog](https://github.com/unclecode/crawl4ai/blob/v0.9.6/CHANGELOG.md)`,
    pl_PL: `Zaktualizowano Crawl4AI do 0.9.6, wraz z wydaniami bezpieczeństwa 0.9.5 i 0.9.6.

**Bezpieczeństwo**

- 0.9.5 i 0.9.6 zamykają 17 podatności zgłoszonych w trybie skoordynowanym, w tym ścieżki SSRF, ReDoS przez wyrażenia regularne dostarczane przez klienta, obejścia limitu rozmiaru żądań oraz wyciek pamięci w monitorze.
- Konteksty przeglądarki są teraz rozdzielane według uwierzytelnionego podmiotu. Ten pakiet używa jednego tokena operatora, więc wszyscy klienci pozostają w jednej partycji.

**Woluminy współdzielone**

- Crawl4AI może teraz zapisywać zrzuty ekranu i pliki PDF na woluminie współdzielonym z przyznanym prawem zapisu, wybieranym nową akcją **Ustaw wolumin wyjściowy**. Artefakty trafiają do folderu \`crawl4ai\` na woluminie i zachowują godzinny czas ważności.
- Jeśli wybrany wolumin jest niedostępny, nie jest już udostępniony, ma dostęp tylko do odczytu lub jego folder \`crawl4ai\` nie może zostać użyty, Crawl4AI używa woluminu pakietu, a kontrola stanu **Współdzielony wolumin wyjściowy** to zgłasza.

**Zmiany**

- Niektóre żądania korzystające z wyrażeń regularnych klienta, \`wait_for\` w JavaScripcie, \`browser_mode\` lub nieznanych opcji Markdown są teraz odrzucane; oczekiwanie na zrzut ekranu ma limit.
- MCP przez WebSocket teraz działa.
- Odczyt monitora wymaga teraz tokena administratora. Token API pakietu ma uprawnienia administratora.
- Głębokie indeksowanie pozostaje wyłączone; wymaga opcji upstream, której ten pakiet nie udostępnia.

Istniejące tokeny API, artefakty i ustawienia nie wymagają zmian. [Pełny dziennik zmian](https://github.com/unclecode/crawl4ai/blob/v0.9.6/CHANGELOG.md)`,
    fr_FR: `Crawl4AI a été mis à jour vers 0.9.6, y compris les versions de sécurité 0.9.5 et 0.9.6.

**Sécurité**

- 0.9.5 et 0.9.6 corrigent 17 avis divulgués de manière coordonnée, notamment des chemins SSRF, des ReDoS via des expressions régulières fournies par le client, des contournements de la limite de taille des requêtes et une fuite de mémoire dans le moniteur.
- Les contextes de navigateur sont désormais séparés par principal authentifié. Ce paquet utilise un seul jeton d'opérateur, donc tous les clients restent dans une seule partition.

**Volumes partagés**

- Crawl4AI peut désormais écrire les captures d'écran et les PDF sur un volume partagé auquel vous accordez l'accès en lecture/écriture, sélectionné avec la nouvelle action **Définir le volume de sortie**. Les artefacts sont placés dans un dossier \`crawl4ai\` du volume et conservent l'expiration d'une heure.
- Si le volume sélectionné est indisponible, n'est plus accordé, est en lecture seule ou si son dossier \`crawl4ai\` n'est pas utilisable, Crawl4AI revient au volume du paquet et le contrôle d'état **Volume de sortie partagé** le signale.

**Changements**

- Certaines requêtes utilisant des expressions régulières fournies par le client, \`wait_for\` en JavaScript, \`browser_mode\` ou des options Markdown inconnues sont désormais refusées ; l'attente des captures d'écran est plafonnée.
- MCP sur WebSocket fonctionne désormais.
- La lecture du moniteur nécessite désormais le jeton d'administrateur. Le jeton d'API du paquet est administrateur.
- Le crawl profond reste désactivé ; il nécessite une option amont que ce paquet n'expose pas.

Les jetons d'API, artefacts et réglages existants ne nécessitent aucune action. [Journal des modifications complet](https://github.com/unclecode/crawl4ai/blob/v0.9.6/CHANGELOG.md)`,
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
