import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.9.6:0',
  releaseNotes: {
    en_US: `Updated Crawl4AI to 0.9.6, including the 0.9.5 and 0.9.6 security releases.

**Security**

- 0.9.5 and 0.9.6 close 17 coordinated-disclosure advisories, including SSRF paths, ReDoS through caller-supplied regexes, request-size limit bypasses, and a monitor memory leak.
- Browser contexts are now partitioned by authenticated principal. This package uses one operator token, so all clients remain in one partition.

**Changes**

- Some request bodies that use caller-supplied regexes, JavaScript \`wait_for\`, \`browser_mode\`, or unknown Markdown options are now rejected; screenshot waits are capped.
- The MCP WebSocket transport is patched to work with the image's current MCP runtime.
- Monitor reads now require the admin token. The package's API token is admin.
- Deep crawling remains off; it requires an upstream opt-in this package does not expose.

Existing API tokens, artifacts, and settings need no action. [Full changelog](https://github.com/unclecode/crawl4ai/blob/v0.9.6/CHANGELOG.md)`,
    es_ES: `Se actualizó Crawl4AI a 0.9.6, incluidas las versiones de seguridad 0.9.5 y 0.9.6.

**Seguridad**

- 0.9.5 y 0.9.6 cierran 17 avisos divulgados de forma coordinada, entre ellos rutas SSRF, ReDoS mediante expresiones regulares proporcionadas por el cliente, omisiones en los límites de tamaño de las solicitudes y una fuga de memoria en el monitor.
- Los contextos del navegador ahora se dividen por principal autenticado. Este paquete usa un único token de operador, por lo que todos los clientes permanecen en una sola partición.

**Cambios**

- Ahora se rechazan algunas solicitudes que usan expresiones regulares del cliente, \`wait_for\` con JavaScript, \`browser_mode\` u opciones desconocidas de Markdown; las esperas de captura de pantalla tienen un límite.
- El transporte WebSocket de MCP está parcheado para funcionar con el entorno MCP actual de la imagen.
- La lectura del monitor ahora requiere el token de administrador. El token de API del paquete es de administrador.
- El rastreo profundo sigue desactivado; requiere una opción de upstream que este paquete no expone.

Los tokens, artefactos y ajustes existentes no necesitan cambios. [Registro de cambios completo](https://github.com/unclecode/crawl4ai/blob/v0.9.6/CHANGELOG.md)`,
    de_DE: `Crawl4AI wurde auf 0.9.6 aktualisiert, einschließlich der Sicherheitsversionen 0.9.5 und 0.9.6.

**Sicherheit**

- 0.9.5 und 0.9.6 schließen 17 koordiniert gemeldete Sicherheitslücken, darunter SSRF-Pfade, ReDoS durch vom Client bereitgestellte reguläre Ausdrücke, Umgehungen der Größenbeschränkung für Anfragen und ein Speicherleck im Monitor.
- Browser-Kontexte werden jetzt nach authentifiziertem Principal getrennt. Dieses Paket verwendet ein einziges Operator-Token, sodass alle Clients in einer Partition bleiben.

**Änderungen**

- Einige Anfragen mit vom Client bereitgestellten regulären Ausdrücken, JavaScript-\`wait_for\`, \`browser_mode\` oder unbekannten Markdown-Optionen werden jetzt abgelehnt; Wartezeiten für Screenshots sind begrenzt.
- Der MCP-WebSocket-Transport ist gepatcht, damit er mit der aktuellen MCP-Laufzeit des Images funktioniert.
- Das Lesen des Monitors erfordert jetzt das Admin-Token. Das API-Token des Pakets hat Admin-Rechte.
- Deep Crawling bleibt deaktiviert; es erfordert eine Upstream-Option, die dieses Paket nicht bereitstellt.

Vorhandene API-Token, Artefakte und Einstellungen müssen nicht geändert werden. [Vollständiges Changelog](https://github.com/unclecode/crawl4ai/blob/v0.9.6/CHANGELOG.md)`,
    pl_PL: `Zaktualizowano Crawl4AI do 0.9.6, wraz z wydaniami bezpieczeństwa 0.9.5 i 0.9.6.

**Bezpieczeństwo**

- 0.9.5 i 0.9.6 zamykają 17 podatności zgłoszonych w trybie skoordynowanym, w tym ścieżki SSRF, ReDoS przez wyrażenia regularne dostarczane przez klienta, obejścia limitu rozmiaru żądań oraz wyciek pamięci w monitorze.
- Konteksty przeglądarki są teraz rozdzielane według uwierzytelnionego podmiotu. Ten pakiet używa jednego tokena operatora, więc wszyscy klienci pozostają w jednej partycji.

**Zmiany**

- Niektóre żądania korzystające z wyrażeń regularnych klienta, \`wait_for\` w JavaScripcie, \`browser_mode\` lub nieznanych opcji Markdown są teraz odrzucane; oczekiwanie na zrzut ekranu ma limit.
- Transport WebSocket MCP jest poprawiony, aby działał z obecnym środowiskiem MCP obrazu.
- Odczyt monitora wymaga teraz tokena administratora. Token API pakietu ma uprawnienia administratora.
- Głębokie indeksowanie pozostaje wyłączone; wymaga opcji upstream, której ten pakiet nie udostępnia.

Istniejące tokeny API, artefakty i ustawienia nie wymagają zmian. [Pełny dziennik zmian](https://github.com/unclecode/crawl4ai/blob/v0.9.6/CHANGELOG.md)`,
    fr_FR: `Crawl4AI a été mis à jour vers 0.9.6, y compris les versions de sécurité 0.9.5 et 0.9.6.

**Sécurité**

- 0.9.5 et 0.9.6 corrigent 17 avis divulgués de manière coordonnée, notamment des chemins SSRF, des ReDoS via des expressions régulières fournies par le client, des contournements de la limite de taille des requêtes et une fuite de mémoire dans le moniteur.
- Les contextes de navigateur sont désormais séparés par principal authentifié. Ce paquet utilise un seul jeton d'opérateur, donc tous les clients restent dans une seule partition.

**Changements**

- Certaines requêtes utilisant des expressions régulières fournies par le client, \`wait_for\` en JavaScript, \`browser_mode\` ou des options Markdown inconnues sont désormais refusées ; l'attente des captures d'écran est plafonnée.
- Le transport WebSocket MCP est corrigé pour fonctionner avec l'environnement MCP actuel de l'image.
- La lecture du moniteur nécessite désormais le jeton d'administrateur. Le jeton d'API du paquet est administrateur.
- Le crawl profond reste désactivé ; il nécessite une option amont que ce paquet n'expose pas.

Les jetons d'API, artefacts et réglages existants ne nécessitent aucune action. [Journal des modifications complet](https://github.com/unclecode/crawl4ai/blob/v0.9.6/CHANGELOG.md)`,
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
