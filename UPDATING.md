# Updating the upstream version

This package wraps the prebuilt
[Crawl4AI](https://github.com/unclecode/crawl4ai) Docker image,
`unclecode/crawl4ai`, in a thin root `Dockerfile`. There is no fork and no source
build.

## Determining the upstream version

Upstream ships to Docker Hub, and its tags — not the GitHub release tags — are
what this package pins:

```sh
curl -s "https://hub.docker.com/v2/repositories/unclecode/crawl4ai/tags?page_size=25" \
  | jq -r '.results[].name'
```

Take a stable numeric tag; avoid `latest` and any pre-release suffix. Confirm it
is multi-arch before pinning it:

```sh
docker buildx imagetools inspect unclecode/crawl4ai:<new version> \
  --format '{{range .Manifest.Manifests}}{{.Platform.OS}}/{{.Platform.Architecture}} {{end}}'
```

Both `linux/amd64` and `linux/arm64` must be present. The current upstream pin lives
in `Dockerfile`.

Read the upstream [CHANGELOG](https://github.com/unclecode/crawl4ai/blob/main/CHANGELOG.md)
and [migration guide](https://github.com/unclecode/crawl4ai/blob/main/deploy/docker/MIGRATION.md)
against the tag. Minor releases here have carried breaking configuration
changes.

## Applying the bump

- Resolve the selected Crawl4AI tag's multi-architecture index digest and update
  both in `Dockerfile`. The digest prevents a rebuilt tag from silently changing
  the inspected runtimes. Confirm it still supplies amd64 and arm64.
- Re-check the security floors the Dockerfile asserts. The selected image must
  supply `certifi >= 2026.10.19`, `Pillow >= 13`, `brotli >= 1.2.1`,
  `playwright >= 1.64.1`, `patchright >= 1.64.2`, and no compromised eMudhra
  fingerprint in either `/etc/ssl/certs/ca-certificates.crt` or certifi's
  bundle. The Dockerfile only verifies these; it does not upgrade them. If a
  future image regresses a floor, add an install step and update the assertion
  together.

  ```sh
  docker run --rm --entrypoint python unclecode/crawl4ai:<new version> -m pip show certifi pillow brotli playwright patchright
  docker run --rm --entrypoint python unclecode/crawl4ai:<new version> -c '
import certifi
from pathlib import Path

fingerprint = "MIICTjCCAdOgAwIBAgIKPPYHqWhwDtqLhDAKBggqhkjOPQQDAzBr"
for path in (Path("/etc/ssl/certs/ca-certificates.crt"), Path(certifi.where())):
    if fingerprint in path.read_text(encoding="utf-8"):
        raise SystemExit(f"compromised eMudhra CA still present in {path}")
print("CA bundles clean")
'
  ```

  The Python check fails if either bundle contains the compromised certificate or
  is missing.

- The `driver-node` stage replaces only Patchright's private Node. Patchright
  currently bundles 24.22.1; the stage installs 24.24.0, and the guard requires
  the same major and a strictly newer replacement. Playwright already bundles
  26.15.1, so it is not in the loop; if a future image regresses it, add a
  separate major-26 stage rather than reusing the 24.x one. The loop can be
  dropped only once Patchright bundles a Node at least as new as the stage's
  (24.24.0), because the guard requires a strictly newer replacement (its
  `old != new` check fails when the replacement equals the bundled runtime);
  once no driver needs a replacement, remove the `driver-node` stage and its
  `--mount`/copy line too. Update the Node stage tag and multi-architecture
  digest together.
  The Dockerfile also asserts Playwright Node >= 26.13.1 and Patchright Node >=
  24.22.3 after the replacement.

  ```sh
  docker run --rm --entrypoint python unclecode/crawl4ai:<new version> -c '
from importlib import import_module
import subprocess
for driver in ("playwright", "patchright"):
    exe = import_module(f"{driver}._impl._driver").compute_driver_executable()[0]
    print(driver, subprocess.check_output([exe, "--version"], text=True).strip())
'
  ```
- Re-check `patches/mcp-bridge.patch`. The image's `mcp` 1.30 requires
  `SessionMessage` wrappers on the MCP WebSocket bridge; the SSE transport
  already supplies them. Verify both transports after every bump, and remove the
  patch once upstream carries the compatibility fix.
- Re-check `patches/playground-stream.patch`. Verify that the playground's
  normal and stress-test views report a streamed crawl as complete only when its
  final record is `{"status":"completed"}`. Remove the patch when upstream
  handles completion in both views.
- Re-read `deploy/docker/entrypoint.sh`, `supervisord.conf`, and `config.yml`
  from upstream at the new tag, and confirm what this package depends on:
  - the entrypoint still resolves the gunicorn bind from `CRAWL4AI_API_TOKEN`
    (or `CRAWL4AI_JWT_ENABLED=true` as the alternate credential), binding
    loopback when both are unset — this is what makes the token task
    `critical`;
  - the entrypoint still ends in `exec supervisord`, which is what `runAsInit`
    is for;
  - the port in `startos/utils.ts` still matches;
  - the server still runs as `appuser` and still writes
    `/var/lib/crawl4ai/outputs`, which the `fix-permissions` oneshot chowns;
  - the server still reads `CRAWL4AI_ARTIFACT_DIR` at startup, `init_store()`
    still creates that directory mode `0700`, and the janitor still reaps
    expired regular files and any non-regular entry it can unlink (such as a
    symlink) directly inside it, leaving directories in place. The preparatory
    check in `startos/main.ts` adopts an existing `crawl4ai` folder only when
    it is empty or holds the `.managed-by-crawl4ai` marker directory, which
    depends on that directory-survival behavior; it also refuses a symlink,
    non-directory, or folder whose entries cannot be listed. That check requires
    `find` in the image with `-mindepth`, `-maxdepth`, `-print`, and `-quit`
    support (`command -v find`, and test the flags on an empty directory): if a
    future image removes `find` or changes those flags, existing unmarked
    `crawl4ai` folders fail closed with exit 46. A
    selected shared volume's dedicated `crawl4ai` subfolder is mounted at
    `/mnt/volumes/output` and `CRAWL4AI_ARTIFACT_DIR` points at it — never point
    the variable at the volume root.
- Confirm the browsers are still baked into the image, since the package mounts
  nothing for them:

  ```sh
  docker run --rm --entrypoint sh unclecode/crawl4ai:<new version> \
    -c 'ls /home/appuser/.cache/ms-playwright/'
  ```

  If a future image stops shipping them, install them from a oneshot rather than
  mounting a volume at that path.
- Check whether the artifact TTL and quota defaults moved; `README.md` and
  `instructions.md` both state them, and both are user-visible promises.
- Check whether the per-crawl `limits.wall_clock_s` default moved; `README.md`
  and `instructions.md` state the current 5-minute limit.
