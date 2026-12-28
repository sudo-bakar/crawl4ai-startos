<p align="center">
  <img src="icon.svg" alt="Crawl4AI Logo" width="21%">
</p>

# Crawl4AI on StartOS

> Everything not listed in this document should behave the same as upstream
> Crawl4AI. If a feature, setting, or behavior is not mentioned here, the
> upstream documentation is accurate and fully applicable — see the
> Documentation section of `instructions.md` for links.

Crawl4AI is an LLM-oriented web crawler and scraper. Its Docker server exposes a
REST API for crawling, screenshots, PDFs, and Markdown extraction, alongside a
playground, a live monitor, and Model Context Protocol endpoints. This package
runs that image with runtime patches for its browser driver and MCP transport,
turns its API token into a StartOS action because the token is what decides
whether the server is reachable at all, and can write screenshot and PDF
artifacts to a shared volume the user grants it.

- **Upstream repo:** <https://github.com/unclecode/crawl4ai>
- **Wrapper repo:** <https://github.com/Start9-Community/crawl4ai-startos>

---

## Table of Contents

- [Image and Container Runtime](#image-and-container-runtime)
- [Volume and Data Layout](#volume-and-data-layout)
- [Shared Output Volume](#shared-output-volume)
- [File Models](#file-models)
- [Dependencies](#dependencies)
- [Network Access and Interfaces](#network-access-and-interfaces)
- [Installation and First-Run Flow](#installation-and-first-run-flow)
- [Actions](#actions)
- [Tasks](#tasks)
- [Health Checks](#health-checks)
- [Backups and Restore](#backups-and-restore)
- [Limitations and Differences](#limitations-and-differences)
- [Quick Reference for AI Consumers](#quick-reference-for-ai-consumers)

---

## Image and Container Runtime

One upstream image with a permissions oneshot in front of it. The root
`Dockerfile` patches the MCP WebSocket bridge and the playground's stream
status. It replaces Patchright's private Node with a patched release of the
same major. Playwright's driver already ships a patched Node. Build guards
reject a Node major change or downgrade, a Python dependency below its floor,
the compromised eMudhra root in the system or certifi bundle, or a patch that
does not apply. The upstream and Node images are digest-pinned;
Python driver packages and baked browser revisions stay unchanged.

| Property      | Value                          |
| ------------- | ------------------------------ |
| Image         | `unclecode/crawl4ai`           |
| Architectures | x86_64, aarch64                |
| Command       | the image's own entrypoint     |
| Runtime user  | `appuser`, an unprivileged account |

| Subcontainer         | Purpose                                                |
| -------------------- | ------------------------------------------------------ |
| `crawl4ai-sub`       | The server — the one to `attach` to                    |
| `crawl4ai-fixperms`  | The `fix-permissions` oneshot; exits before the server |
| `crawl4ai-shared-prep` | Only when a shared output volume is selected; prepares its `crawl4ai` subfolder, then exits |

The `fix-permissions` oneshot only fixes the package output subpath. When a
shared output volume is selected, a short-lived container before the server
prepares the volume's dedicated `crawl4ai` subfolder (and on local and
external-drive grants hands it to `appuser`); it refuses symlinks and
non-directory entries and never touches anything else in the volume.

The image's entrypoint resolves the gunicorn bind address from the configured
credential (`CRAWL4AI_API_TOKEN`, or JWT enablement), generates an ephemeral
Redis password if none is supplied, and then execs `supervisord`. Because
supervisord has to be PID 1 to manage gunicorn and the in-container Redis, the
daemon runs with `runAsInit`.

A headless Chromium and the Playwright and Patchright drivers are baked into the
image and are deliberately not backed by a volume — there is nothing to persist
and nothing to download at boot.

Redis runs inside the container on loopback with a generated password, purely as
the server's job queue. Its port is never bound and its snapshots are discarded
at restart.

## Volume and Data Layout

One package volume with two distinct tenants, plus an optional shared output
volume.

| Volume | Subpath / Mount Point | Purpose |
| ------ | --------------------- | ------- |
| `main` | `outputs` → `/var/lib/crawl4ai/outputs` | Default screenshot and PDF artifact store |
| `main` | `store.json` at the volume root | API token and selected output volume ID |
| shared output volume (optional) | its `crawl4ai` subfolder → `/mnt/volumes/output` (`CRAWL4AI_ARTIFACT_DIR`) | Screenshot and PDF artifact store when selected |

**The artifact store is a cache, not storage.** Upstream expires each artifact
an hour after it is written, caps the directory at 2 GiB, and reaps oldest-first
when it goes over — by a janitor task and again on read, which unlinks an
expired file and reports it missing. `/screenshot` and `/pdf` hand back an id
the caller is expected to fetch promptly. Mounting the directory keeps its quota
off the container's ephemeral layer and gives it stable ownership across
rebuilds; it does not make an artifact durable.

StartOS hands the mounted subpath over root-owned on every start while the
server writes it as `appuser`, which is what the `fix-permissions` oneshot
corrects before the daemon runs.

## Shared Output Volume

The package declares `sharedVolumes: true`, so StartOS offers it under
**System → Shared Volumes** and on the service's own **Shared Volumes** tab. The
service requests no access by itself; the user grants each volume independently
as **Read** or **Read/write**.

The **Set Output Volume** action selects where artifacts are written: the
package's `outputs` subpath (the default) or a shared volume granted
**Read/write** access to Crawl4AI. The selected volume's stable ID is stored in
`store.json` as `outputVolumeId`; **Read** grants appear disabled in the action
and are refused by its handler. No action is required while the default is used.

| State of the selected volume | Artifact directory | Health check |
| ---------------------------- | ------------------ | ------------ |
| Read/write grant, mounted, `crawl4ai` folder prepared | `/mnt/volumes/output` | Success, naming the volume |
| Unavailable, revoked, Read grant, or `crawl4ai` folder unusable | `/var/lib/crawl4ai/outputs` (package volume) | Failure, naming the problem and the fallback |

Before starting the server, the package mounts the selected volume in a
short-lived container and prepares its dedicated `crawl4ai` subfolder: the entry
must be absent or a real directory, never a symlink or other file, or the
service falls back to the package volume. An existing folder is used only when
it is empty or holds the `.managed-by-crawl4ai` marker directory the package
creates in it; a non-empty folder without the marker is never adopted, because
files added to an adopted folder later are still reaped by the janitor. A
folder whose entries cannot be listed is refused the same way. On local and
external-drive grants the package hands that folder to `appuser`; network
grants skip the chown because ownership cannot change. The server then mounts
only that subfolder — at the fixed subcontainer path `/mnt/volumes/output` —
and `CRAWL4AI_ARTIFACT_DIR` points at it, so upstream never gets the shared
volume root.

The `crawl4ai` folder is package-managed: the upstream server chmods it `0700`
as `appuser` where the filesystem permits (a network share ignores the chmod),
and its janitor unlinks expired regular files and any non-regular entry it can
unlink (such as a symlink) directly inside it, whoever created them;
subdirectories are left in place because unlink fails. The one-hour TTL and
2 GiB quota still apply; artifacts are not made durable by a shared volume.

Selecting a volume re-runs `setupMain` and restarts the service (the static
daemon chain is rebuilt like a token rotation). While one is selected, so does
any change to a volume granted to Crawl4AI, selected or not: a grant added,
changed or revoked, a rename, or a change in availability or source. If the
selected volume is unavailable, lacks a usable **Read/write** grant, or its
`crawl4ai` folder cannot be prepared, the service keeps running on its package
volume, keeps the stored ID, and reports the problem through the **Shared Output
Volume** health check. After fixing an unusable `crawl4ai` entry, run **Set
Output Volume** again to re-apply the selection (which restarts the service and
retries preparation) or restart the service. The selected ID survives updates
and restarts; a restored shared volume is a new volume with a new ID and no
grants, so it must be granted and selected again.

## File Models

One model, holding the credential the application does not manage itself and
the selected output volume.

| Model        | File                          | Format |
| ------------ | ----------------------------- | ------ |
| `store.json` | `store.json` on `main`'s root | JSON   |

It holds the `apiToken` key written only by the **Set API Token** action and
read reactively by the daemon as `CRAWL4AI_API_TOKEN`, plus the optional
`outputVolumeId` key written only by **Set Output Volume** (absent when the
package volume is selected). Nothing else writes them, so both survive restarts
and updates, and a backup restores them with the volume. Both reads are
reactive rather than one-shot, so rotating the token or changing the output
volume restarts the container onto the new value with no manual step.

The application's own `config.yml` is baked into the image and left untouched.
Its `trusted_hosts` accepts any Host header the StartOS proxy sets, and its
Chromium flags already suit an unprivileged container, so there is no
configuration file for a user to edit and no hand edit to survive.

## Dependencies

None. Crawling needs outbound DNS and HTTP access to whatever the user points it
at; LLM-backed extraction additionally needs a provider key, which this package
does not expose — see [Limitations](#limitations-and-differences).

## Network Access and Interfaces

One interface carrying everything.

| Interface     | Id    | Type | Port  | Description                                     |
| ------------- | ----- | ---- | ----- | ----------------------------------------------- |
| Web Interface | `web` | ui   | 11235 | Playground, REST API, monitor, and MCP endpoints |

The interface opens on the playground; the REST API, the monitor's WebSocket,
and the MCP endpoints all sit at the root of the same address. The API requires
the token as an `Authorization: Bearer` header — but **the pages themselves do
not**. `/playground/`, `/dashboard/` and `GET /health` are served to anyone who
can reach the address; `/docs`, `/metrics`, `/hooks/info`, `/monitor/*` and every
crawl endpoint require the token. So an unauthenticated visitor gets the UI
shell and nothing it can do.

The path carries a trailing slash deliberately. Uvicorn redirects the bare
`/playground` to `/playground/`, and it builds that redirect from the plaintext
request StartOS proxies to it — so the browser is handed an `http://` URL on the
TLS port and the connection is refused. Addressing the directory directly skips
the redirect. `/dashboard/` has the same shape.

The MCP server offers two transports with different credential rules. The SSE
transport requires the Bearer header on both the event stream and the JSON-RPC
POSTs. The WebSocket transport also accepts the token as a `token` query
parameter, for clients that cannot set headers — upstream scopes that fallback
to WebSocket connections only, so an SSE client sending `?token=` is rejected
before the stream opens and then hangs until it times out.

## Installation and First-Run Flow

**The service is unreachable until the API token is set**, and that is the whole
of the first-run flow. Without a credential the image's entrypoint binds
gunicorn to loopback, which is upstream's secure default and means the StartOS
proxy has nothing to connect to. A `critical` task raised at install points at
the action that fixes it.

The token is not generated at install because it is the user's credential and
has to be shown to them once, which only an action can do.

## Actions

Two actions: one for the API credential, one for the optional artifact
destination.

**Set API Token** (`set-api-token`)

- **When to run it** — at install, when the critical task asks for it; later,
  whenever the token should be rotated or has been lost.
- **What it changes** — the `apiToken` key in `store.json`, and through it the
  daemon's environment.
- **Cost** — a container restart, a few seconds.
- **Repeat safety** — safe to repeat, but not idempotent: every run mints a new
  token and invalidates the old one. Every client has to be updated.
- **Confirmation** — when a token is already stored, StartOS asks the user to
  confirm before the action replaces it. The first run, with no token stored,
  runs without asking.
- **What happens next** — the daemon restarts on the new token and the web
  interface health check goes green again.
- **Outputs** — the token itself, masked and copyable. It is shown once per run;
  losing it means rotating again.

**Set Output Volume** (`set-output-volume`)

- **When to run it** — optionally, to write artifacts to a shared volume instead
  of the package volume; after granting Crawl4AI **Read/write** access to a
  volume; or to switch back to the package volume.
- **What it changes** — the `outputVolumeId` key in `store.json`. The form lists
  the package volume default and every volume granted to Crawl4AI; **Read**
  grants appear disabled and the handler rejects them. The stored value is the
  volume's stable ID, so renaming the volume does not change the selection.
  A stored ID whose volume is revoked or granted **Read** stays selected as a
  disabled option and is rejected if submitted, so it is not cleared until
  another option (such as Package volume) is chosen. Choosing the package
  volume removes the key.
- **Cost** — a container restart. Existing artifacts are not moved.
- **Repeat safety** — safe. A selected volume that becomes unavailable or
  granted **Read**, or whose `crawl4ai` folder cannot be prepared, keeps its
  selection, falls back to the package volume, and fails the health check until
  it becomes usable and is selected again (run the action or restart the
  service) or another option is chosen. Re-applying the same selection restarts
  the service to retry preparation. While a shared volume is selected, granting,
  changing or revoking any volume granted to the service also restarts it.
- **What happens next** — the daemon restarts with `CRAWL4AI_ARTIFACT_DIR`
  pointing at `/mnt/volumes/output` (the volume's `crawl4ai` subfolder) when
  the selected volume mounted, or at `/var/lib/crawl4ai/outputs` otherwise. The
  **Shared Output Volume** health check reports the outcome.

## Tasks

One task, and it blocks startup by design.

| Task          | Severity   | Raised by                     | Cleared by             |
| ------------- | ---------- | ----------------------------- | ---------------------- |
| Set API Token | `critical` | Init, whenever no token is stored | Running the action |

Being `critical`, it suspends the service's ordinary controls until it is
satisfied — which is correct here, because a service with no token cannot be
reached even if it were started. The condition is re-evaluated reactively, so
writing the token clears the task without a restart, and the task does not
return unless the store is emptied.

## Health Checks

One check on the server daemon, plus a conditional standalone check.

| Check           | Displayed              | Method | Grace |
| --------------- | ---------------------- | ------ | ----- |
| `crawl4ai`      | "Web Interface"        | `GET /health` | 60 s |
| `shared-volume` | "Shared Output Volume" | Mount outcome of the selected shared output volume | none (once) |

`/health` is exempt from authentication, as are the static UI shells, so the
check works before any client is configured. The generous grace period covers
gunicorn starting its workers and Chromium initializing. A failure that persists
past it means a worker failed to boot — the service logs carry the Python
traceback, and a browser that cannot launch is the usual cause.

The `shared-volume` check exists only while an `outputVolumeId` is stored in
`store.json`, including after its grant is revoked. It is decided once per start
(`onceTrigger`, `gracePeriod: 0`): success names the mounted volume, and failure
says whether the selected volume is no longer granted, is granted **Read**,
is unavailable, or could not be prepared, while noting the package-volume
fallback. The server's check stays green on fallback.

## Backups and Restore

The `main` volume is copied wholesale — `sdk.Backups.ofVolumes('main')`.
Shared volume contents are never copied by the package backup; each shared
volume is a separate backup item in StartOS. StartOS runs a service backup in a
fresh runtime with shared mounts disabled.

What the package backup is worth is almost entirely `store.json`: restoring it
brings the install back on the same API token, so existing clients keep working.
The `outputs` directory is copied too, but its contents expire an hour after
they are written, so any restore performed later than that recovers no usable
artifacts. Chromium and the browser drivers are in the image's read-only layers
and are never part of a backup.

`store.json` also carries the saved output volume ID. Because a restored shared
volume is a new volume with a new ID and no grants, that saved ID will no longer
match anything: the service falls back to its package volume and the **Shared
Output Volume** health check reports the problem until the restored volume is
granted and selected again.

## Limitations and Differences

The package does not expose every upstream feature, and a few upstream defaults
behave differently behind the StartOS proxy.

1. **LLM-backed functions need a provider key that cannot be set here.** The
   `/llm` endpoint, LLM extraction, and `/md` with `f: "llm"` need a provider key
   this package does not expose. `/md` with `f: "raw"`, `fit`, or `bm25` works
   without one.
2. **JavaScript execution, crawl hooks, and deep crawling are off.** Upstream
   gates JavaScript and hooks behind opt-in settings this package does not
   surface, so `/execute_js` and crawls carrying hooks are refused;
   `/hooks/info` still answers. Deep crawling also requires an upstream opt-in
   (`CRAWL4AI_ALLOW_DEEP_CRAWL=true`) that the package does not set, so requests
   carrying a `deep_crawl_strategy` are refused.
3. **Upstream's request-body hardening is in force.** Caller-supplied regexes,
   JavaScript `wait_for`, `browser_mode` other than `dedicated`, and unknown
   Markdown options are refused in request bodies. Screenshot waits, scroll
   count, scroll wait, viewport dimensions, and device scale factor are capped.
   Chunked bodies over 10 MiB get a `413`.
4. **All clients share one browser-context partition and result cache.** The
   server partitions browser contexts and cache entries by authenticated
   principal, but this package issues one operator token, so every client is the
   same principal. JWT and per-client isolation are not exposed.
5. **Rate limiting counts the proxy, not the client.** Upstream's trusted-proxy
   list is empty, so every request appears to come from the StartOS reverse
   proxy and the limit is shared across all callers rather than applied per
   client.
6. **Artifacts expire after an hour and the limit cannot be changed.** That is
   upstream's default; the package exposes no override, so screenshots and PDFs
   must be downloaded promptly.
7. **Crawls have a five-minute processing deadline.** Upstream's default
   `limits.wall_clock_s` is 300 seconds. A non-streaming `/crawl` that exceeds it
   returns `504` without partial results; a background crawl reports a failed
   job. `/crawl/stream` and `/crawl` with `crawler_config.stream: true` return
   results as they arrive. On timeout the stream ends with an error record (`Crawl exceeded the
   time limit`) instead of `{"status":"completed"}`. The playground reports
   streams without a completion marker as errors. Split large jobs into smaller
   batches.
8. **The playground and monitor are not self-contained, and load third-party
   scripts with no integrity pinning.** Upstream builds both pages from
   CodeMirror, highlight.js and clipboard.js on `cdnjs.cloudflare.com`,
   Tailwind's runtime compiler on `cdn.tailwindcss.com`, and a webfont from
   Google — none of it vendored, and **not one tag carries an `integrity`
   hash**. Three consequences: a browser that cannot reach those hosts stalls on
   a blank page; one that can has told Cloudflare and Google it opened a
   Crawl4AI playground (the page sets `Referrer-Policy: no-referrer`, so they do
   not learn the address); and the API token the user pastes in, which the page
   keeps in `sessionStorage` as `crawl4ai_token`, sits in an origin executing
   four unpinned third-party scripts. Anything those hosts return runs with
   access to it. The package cannot correct this without replacing upstream's
   HTML. The REST and MCP surfaces are unaffected — nothing outside the browser
   touches a CDN.
9. **Crawling memory stays resident between requests.** Upstream pools browsers
   for reuse: one is created per crawl configuration and closed only once it has
   been idle for five minutes — ten for a recently used one, and sooner as the
   container approaches its own memory limit — while a browser's context is
   recycled only after serving 200 pages. The daemon therefore idles far above
   its start-up footprint once anything has been crawled: roughly 0.8 GiB RSS
   observed after five single-page crawls on x86_64, against a 2 GiB
   `hardwareRequirements` floor. On a host that runs other memory-hungry
   services, browser-backed calls can push the whole box into swapping or an
   OOM; verification reproduced a whole-host OOM at 3.8 GiB total RAM with
   sibling services running, while the identical calls passed at 5.8 GiB. The
   page-concurrency cap (`pool.max_pages`) is upstream configuration this
   package does not surface.
10. **The icon is a local rendering.** Upstream publishes no vector form of its
    logo, so `icon.svg` is drawn to match rather than taken from the project.
11. **The `crawl4ai` folder on a shared output volume is package-managed, and
    artifacts there still expire after an hour.** The package creates that
    dedicated subfolder, the upstream server chmods it `0700` as `appuser` where
    the filesystem permits, and its janitor unlinks expired regular files and
    any non-regular entry it can unlink (such as a symlink) directly inside it,
    whoever created them; subdirectories survive because unlink fails. Put
    nothing else in the `crawl4ai` folder; the volume root and its other folders
    are never mounted into the server or touched. On local and external-drive
    grants the folder is owned by `appuser` mode `0700`, so another service or
    user can read it only through Crawl4AI's API unless their access maps to
    that ownership. On a network grant ownership and mode follow the share
    (files appear `nobody` with write permissions), so other services granted
    the volume can read and modify the folder.
12. **A selected shared output volume that is unavailable, granted Read,
    revoked, or has an unusable `crawl4ai` entry falls back to the package
    volume; there is no live remount.** A symlink or non-directory `crawl4ai`
    entry, a non-empty folder without the package's marker, or a folder whose
    entries cannot be listed is refused and never modified. While a shared
    volume is selected, the service restarts when any grant is added, changed,
    revoked, renamed, changes source, or becomes available or unavailable. The
    **Shared Output Volume** health check reports the outcome, and the saved
    volume ID is kept so the selection returns when the volume does.

---

## Quick Reference for AI Consumers

```yaml
package_id: crawl4ai
image: unclecode/crawl4ai
architectures:
  - x86_64
  - aarch64
subcontainers:
  - crawl4ai-sub # the server
  - crawl4ai-fixperms # oneshot, exits before the server starts
  - crawl4ai-shared-prep # short-lived; only when a shared output volume is selected
volumes:
  main: /var/lib/crawl4ai/outputs # subpath `outputs`; store.json at the root
shared_volumes: >-
  optional; the crawl4ai subfolder of a volume granted Read/write and selected
  with Set Output Volume is mounted at /mnt/volumes/output
file_models:
  - store.json
startos_managed_env_vars:
  - CRAWL4AI_API_TOKEN
  - CRAWL4AI_ARTIFACT_DIR # /var/lib/crawl4ai/outputs, or /mnt/volumes/output (the volume's crawl4ai subfolder)
  - PYTHON_ENV
dependencies: []
interfaces:
  web: { type: ui, port: 11235 }
actions:
  - set-api-token
  - set-output-volume
tasks:
  - { action: set-api-token, severity: critical }
health_checks:
  - crawl4ai # displayed "Web Interface"
  - shared-volume # conditional; "Shared Output Volume"
```
