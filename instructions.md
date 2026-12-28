# Crawl4AI

Crawl4AI will not accept connections until you set its API token. That is the
first thing to do after installing, and StartOS will prompt you for it.

## Documentation

- [Crawl4AI self-hosting guide](https://docs.crawl4ai.com/core/self-hosting/) — every endpoint the server exposes and what it returns.
- [Crawl parameters reference](https://docs.crawl4ai.com/api/parameters/) — upstream configuration options, including viewport, device scale factor, and virtual scrolling. The REST API restricts some options; see [Limitations](#limitations).
- [Upstream README](https://github.com/unclecode/crawl4ai#readme) — feature overview and quick-start.

## What you get on StartOS

One web address that serves all of it:

- **A playground** for trying crawls, screenshots, PDFs, and Markdown
  extraction from the browser.
- **A REST API** for the same operations from your own code.
- **A live monitor** showing active crawls, queues, and statistics.
- **MCP endpoints**, so an AI assistant such as Claude Code can crawl through
  this server as a tool.

A headless browser is bundled, so there is nothing to download and pages that
need JavaScript render properly.

## Getting set up

1. Open the service from your Dashboard. It will be showing a **Set API Token**
   task — run it.
2. **Copy the token it gives you.** It is shown once. Every API request you
   make from now on needs it, and if you lose it your only option is to run the
   action again and update everything that used the old one.
3. Wait for the **Web Interface** health check to go green. The service restarts
   with the token applied, which takes a few seconds.
4. Check that the token works:

   ```bash
   curl -H "Authorization: Bearer <your-token>" <address>/hooks/info
   ```

   A valid token returns the available hook actions. (`/health` answers without
   a token, so it confirms the service is up but tells you nothing about the
   token; the UI pages also need no token.)

Throughout the rest of this page, `<address>` means the **Web Interface**
address StartOS shows you, minus the trailing `/playground/` it opens on.

## Using Crawl4AI

Crawl4AI makes its own outbound connections to every site you crawl. If you
publish the Web Interface through a tunnel such as StartTunnel to keep your home
IP private, send the service's outbound traffic through that tunnel too —
otherwise the sites you crawl see your home IP. If you use a tunnel only because
your router cannot forward a port, there is nothing to change.

### Playground

The **Web Interface** link opens the playground. Paste your token into its token
field, and you can run any of the crawl, screenshot, PDF, and Markdown
operations from the browser without writing a request. The monitor lives at
`<address>/dashboard/` and uses the same token.

**Both pages need internet access from the device you are browsing on.**
Crawl4AI builds them from stylesheets and scripts hosted on Cloudflare's CDN and
Google Fonts rather than serving its own, so on a machine that cannot reach
those the page stalls while loading and never finishes. That is upstream's
design and nothing in StartOS can supply the files locally. The REST API and the
MCP endpoints below have no such dependency and work regardless.

Because of that, treat the token you paste into the page as exposed to those
providers: the page runs their code alongside it. If that matters to you, use
the API directly and leave the playground alone.

### REST API

Send `Authorization: Bearer <your-token>` on every API request except `/health`
(the UI pages need no token). A minimal crawl:

```bash
curl -X POST \
  -H "Authorization: Bearer <your-token>" \
  -H "Content-Type: application/json" \
  -d '{"urls":["https://example.com"]}' \
  <address>/crawl
```

### Connecting an AI assistant

Two Model Context Protocol transports are available on the same address, and
they authenticate differently:

| Transport | URL                     | How to authenticate                                                     |
| --------- | ----------------------- | ----------------------------------------------------------------------- |
| SSE       | `<address>/mcp/sse`     | `Authorization: Bearer <your-token>` header, on both the stream and the POSTs |
| WebSocket | `<address>/mcp/ws`, with a `ws://` or `wss://` scheme | the same header, or `?token=<your-token>` in the URL |

Configure the header if your client can set one. **Do not put `?token=` on the
SSE URL** — it is rejected, and the symptom is a client that hangs rather than
one that reports an error. If your client cannot set headers at all, use the
WebSocket transport.

### Screenshots and PDFs expire

When you call `/screenshot` or `/pdf`, the server saves the file and hands you an
id to fetch it with. **It deletes that file an hour later**, and deletes the
oldest files early if the store passes 2 GB. This is Crawl4AI's own behavior and
there is no setting here to change it — download anything you want to keep as
soon as you have its id, and do not treat the server as storage. The same expiry
applies when artifacts are written to a shared volume.

### Saving artifacts to a shared volume

By default screenshots and PDFs are stored in the service's own package volume.
To put them on a shared volume instead:

1. In StartOS, open **System → Shared Volumes** and create a volume, or pick one
   you already have.
2. Give Crawl4AI **Read/write** access to it, either there or on this service's
   **Shared Volumes** tab. A **Read** grant cannot hold artifacts.
3. Run **Set Output Volume** and pick the volume (or **Package volume (default)**
   to switch back).

The service restarts when you change the selection and, while a shared volume is
selected, whenever a volume granted to Crawl4AI changes: a grant added, changed
or revoked, a rename, or a change in availability or source. New artifacts go
into a `crawl4ai` folder on the shared volume; existing artifacts are not moved.

Things to know:

- **The `crawl4ai` folder belongs to Crawl4AI.** The server sets that folder's
  permissions where the share allows it, and its cleanup deletes expired files —
  and any removable symlink or other non-regular entry — directly inside it,
  whoever put them there. Subfolders are left alone, but keep other files out of
  the `crawl4ai` folder; other files in the shared volume are never touched, and
  the server itself only mounts the `crawl4ai` folder.
- **If the shared volume already has a `crawl4ai` symlink, file, or non-empty
  folder without the package's `.managed-by-crawl4ai` marker directory, or a
  folder whose entries cannot be listed**, the service will not use it: it falls
  back to its package volume and the **Shared Output Volume** health check
  reports the problem. Fix, rename, or remove the entry, then run **Set Output
  Volume** again (or restart the service) to retry. Files added later to an
  adopted marked folder are still subject to the same cleanup.
- **Artifacts still expire after an hour** on a shared volume, and the 2 GB cap
  still applies. A shared volume does not make them durable.
- **If the selected volume is unavailable or its access is revoked or changed to
  Read**, the service keeps running on its package volume and the **Shared
  Output Volume** health check reports the problem. Reconnect the volume or
  choose another option; a grant change restarts the service by itself.
- **The selection survives renaming the volume**, because it is tied to the
  volume's identity, not its name.
- **A restored shared volume has a new identity and no access grants.** Give
  Crawl4AI access again and select the restored copy with **Set Output Volume**.
  Until then the service uses its package volume and the health check reports a
  problem.

### Actions

- **Set API Token** — generates a new token and shows it to you once. Run it
  from the **Actions** tab whenever you want to rotate it. Once a token exists,
  StartOS asks you to confirm first, because every client using the old token
  stops working immediately.
- **Set Output Volume** — chooses the package volume or a shared volume granted
  **Read/write** for screenshots and PDFs. See
  [Saving artifacts to a shared volume](#saving-artifacts-to-a-shared-volume).

## Limitations

- **LLM-backed extraction needs a provider key that cannot be set here.** The
  `/llm` endpoint, LLM extraction, and `/md` with `f: "llm"` need a key this
  package does not expose. `/md` with `f: "raw"`, `fit`, or `bm25` works without
  one.
- **`/execute_js`, crawl hooks, and deep crawling are turned off** and return an
  error. The `/hooks/info` endpoint still works.
- **Some advanced request fields are refused.** Caller-supplied regexes,
  JavaScript `wait_for`, `browser_mode` other than `dedicated`, and unknown
  Markdown options are rejected. Screenshot waits, scroll count, scroll wait,
  viewport dimensions, and device scale factor are capped.
- **All API clients share one browser session partition and result cache.** The
  server isolates browser contexts and cache entries per authenticated
  principal, but this package gives every client the same operator token.
- **The bundled browser stays in memory between requests.** The server keeps its
  browser open after a crawl so the next one starts faster, and it can take a
  few minutes to close once idle. Plan for roughly a gigabyte of memory once the
  service has been used, and give the host headroom if you run other
  memory-hungry services alongside — on a small server, heavy crawling can push
  it into swapping.
- **Crawls have a five-minute processing deadline.** A non-streaming `/crawl`
  that times out fails without returning partial results. If a streaming crawl
  times out, it sends an error record (`Crawl exceeded the time limit`) instead
  of the completion marker. The playground reports incomplete streams as
  errors. Split large jobs into smaller batches.
- **The playground and monitor load their interface from Cloudflare's CDN and
  Google Fonts.** They will not render on a device without internet access, and
  opening them tells those providers you did. The API is unaffected.
- **The two pages are readable by anyone who can reach the address**, with no
  token. They show nothing on their own — every button behind them needs the
  token — but if that bothers you, keep the service on addresses you trust.
- **A shared volume used for artifacts must be granted Read/write**, and the
  service only uses its dedicated `crawl4ai` folder. Other files in that folder
  can be removed by the artifact cleanup. On the server's drive or an attached
  drive the folder belongs to the service's user, so other services or users may
  not be able to read it directly; on a network share the share's own
  permissions apply and other services granted the volume can read it.
