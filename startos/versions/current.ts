import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.9.7:0',
  releaseNotes: {
    en_US: `Updated Crawl4AI to 0.9.7, a security and bug-fix release.

**Security**

- 0.9.7 closes six coordinated-disclosure advisories: JavaScript injection through iframe processing when enabled, memory exhaustion from a crafted table header, unbounded virtual-scroll and streaming behavior, cross-caller sharing of result-cache entries, a regular-expression denial of service in \`robots.txt\` wildcard matching, and a bypass of the viewport and device-scale-factor caps.

**Request limits**

- Untrusted request fields are capped: scroll count, scroll wait, viewport dimensions, and device scale factor.
- Streaming crawls (\`/crawl/stream\`) are bounded by the five-minute deadline. When a stream exceeds it, the server ends it with an error record (\`Crawl exceeded the time limit\`) and sends no completion marker. The playground reports a stream that ends without that marker as an error.

**Result cache**

- Cached results are keyed by caller identity. Because this package provides a single operator API token, all clients using that token share one result cache, as they do one browser-context partition.

Existing API tokens and settings need no action. [Full changelog](https://github.com/unclecode/crawl4ai/blob/v0.9.7/CHANGELOG.md)`,
    es_ES: `Se actualizó Crawl4AI a 0.9.7, una versión de seguridad y corrección de errores.

**Seguridad**

- 0.9.7 cierra seis avisos divulgados de forma coordinada: inyección de JavaScript mediante el procesamiento de iframes cuando está habilitado, agotamiento de memoria mediante una cabecera de tabla manipulada, comportamiento sin límite en el desplazamiento virtual y el streaming, entradas de caché de resultados compartidas entre clientes, una denegación de servicio por expresión regular en la coincidencia de comodines de \`robots.txt\` y una omisión de los límites de viewport y factor de escala del dispositivo.

**Límites de solicitud**

- Los campos de solicitud no confiables están limitados: número de desplazamientos, espera entre desplazamientos, dimensiones del viewport y factor de escala del dispositivo.
- Los rastreos en streaming (\`/crawl/stream\`) están acotados por el plazo de cinco minutos. Si un stream lo supera, el servidor lo finaliza con un registro de error (\`Crawl exceeded the time limit\`) y no envía marcador de finalización. El playground informa de un stream que termina sin ese marcador como un error.

**Caché de resultados**

- Los resultados en caché se identifican por la identidad del llamador. Como este paquete ofrece un único token de API de operador, todos los clientes que lo usan comparten una misma caché de resultados, igual que comparten una partición del contexto del navegador.

Los tokens y ajustes de API existentes no necesitan cambios. [Registro de cambios completo](https://github.com/unclecode/crawl4ai/blob/v0.9.7/CHANGELOG.md)`,
    de_DE: `Crawl4AI wurde auf 0.9.7 aktualisiert, eine Sicherheits- und Fehlerbehebungsversion.

**Sicherheit**

- 0.9.7 schließt sechs koordiniert gemeldete Sicherheitslücken: JavaScript-Injektion durch die Verarbeitung von iframes, wenn sie aktiviert ist, Speichererschöpfung durch einen manipulierten Tabellenkopf, unbegrenztes Verhalten bei virtuellem Scrollen und Streaming, zwischen Aufrufern geteilte Ergebnis-Cache-Einträge, eine Regular-Expression-Denial-of-Service in der Wildcard-Erkennung von \`robots.txt\` sowie eine Umgehung der Grenzen für Viewport und Geräteskalierungsfaktor.

**Anfragegrenzen**

- Nicht vertrauenswürdige Anfragefelder sind begrenzt: Scroll-Anzahl, Wartezeit zwischen Scrolls, Viewport-Abmessungen und Geräteskalierungsfaktor.
- Streaming-Crawls (\`/crawl/stream\`) sind an die Frist von fünf Minuten gebunden. Überschreitet ein Stream sie, beendet der Server ihn mit einem Fehlereintrag (\`Crawl exceeded the time limit\`) und sendet kein Abschlussmerkmal. Der Playground meldet einen Stream, der ohne dieses Merkmal endet, als Fehler.

**Ergebnis-Cache**

- Zwischengespeicherte Ergebnisse werden nach der Identität des Aufrufers getrennt. Da dieses Paket ein einziges Operator-API-Token bereitstellt, teilen alle Clients mit diesem Token einen Ergebnis-Cache, so wie sie sich auch eine Browser-Kontextpartition teilen.

Vorhandene API-Token und Einstellungen müssen nicht geändert werden. [Vollständiges Changelog](https://github.com/unclecode/crawl4ai/blob/v0.9.7/CHANGELOG.md)`,
    pl_PL: `Zaktualizowano Crawl4AI do 0.9.7, wydania bezpieczeństwa i poprawek błędów.

**Bezpieczeństwo**

- 0.9.7 zamyka sześć podatności zgłoszonych w trybie skoordynowanym: wstrzyknięcie JavaScript przez przetwarzanie iframe, gdy jest włączone, wyczerpanie pamięci przez spreparowany nagłówek tabeli, nieograniczone zachowanie wirtualnego przewijania i strumieniowania, współdzielone między wywołującymi wpisy pamięci podręcznej wyników, atak typu odmowa usługi przez wyrażenie regularne w dopasowaniu wieloznaczników \`robots.txt\` oraz obejście limitów rozmiaru okna i współczynnika skalowania urządzenia.

**Limity żądań**

- Niezaufane pola żądań są ograniczone: liczba przewinięć, oczekiwanie między przewinięciami, wymiary okna i współczynnik skalowania urządzenia.
- Żądania do \`/crawl/stream\` są ograniczone pięciominutowym terminem. Gdy strumień go przekroczy, serwer kończy go wpisem błędu (\`Crawl exceeded the time limit\`) i nie wysyła znacznika zakończenia. Playground zgłasza strumień, który kończy się bez tego znacznika, jako błąd.

**Pamięć podręczna wyników**

- Wyniki w pamięci podręcznej są rozdzielane według tożsamości wywołującego. Ponieważ ten pakiet udostępnia jeden token API operatora, wszyscy klienci używający tego tokena dzielą jedną pamięć podręczną wyników, podobnie jak dzielą jedną partycję kontekstu przeglądarki.

Istniejące tokeny API i ustawienia nie wymagają zmian. [Pełny dziennik zmian](https://github.com/unclecode/crawl4ai/blob/v0.9.7/CHANGELOG.md)`,
    fr_FR: `Crawl4AI a été mis à jour vers 0.9.7, une version de sécurité et de corrections de bogues.

**Sécurité**

- 0.9.7 corrige six avis divulgués de manière coordonnée : injection de JavaScript via le traitement des iframes lorsqu'il est activé, épuisement de mémoire via un en-tête de tableau forgé, comportement non borné du défilement virtuel et du streaming, entrées de cache de résultats partagées entre appelants, déni de service par expression régulière dans la correspondance des jokers de \`robots.txt\` et contournement des limites de viewport et de facteur d'échelle de l'appareil.

**Limites des requêtes**

- Les champs de requête non fiables sont plafonnés : nombre de défilements, attente entre les défilements, dimensions de la fenêtre et facteur d'échelle de l'appareil.
- Les requêtes vers \`/crawl/stream\` sont bornées par la limite de cinq minutes. Lorsqu'un flux la dépasse, le serveur l'arrête avec un enregistrement d'erreur (\`Crawl exceeded the time limit\`) et n'envoie pas de marqueur de fin. Le playground signale comme une erreur un flux qui se termine sans ce marqueur.

**Cache de résultats**

- Les résultats en cache sont distingués par l'identité de l'appelant. Comme ce paquet fournit un seul jeton d'API opérateur, tous les clients utilisant ce jeton partagent un même cache de résultats, de la même façon qu'ils partagent une même partition de contexte de navigateur.

Les jetons d'API et les réglages existants ne nécessitent aucune action. [Journal des modifications complet](https://github.com/unclecode/crawl4ai/blob/v0.9.7/CHANGELOG.md)`,
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
