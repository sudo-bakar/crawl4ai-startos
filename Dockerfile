FROM node:24.22.3-bookworm-slim@sha256:873f586f3794f52281bd039bf02c048a0be08fde619338f9941bad1eb6b34530 AS driver-node
FROM unclecode/crawl4ai:0.9.6@sha256:4603d7c4d69769673dfa1214fa9abbcac2a874d4d9af07d784782af528b65c68
USER root
# The image's mcp 1.30 requires SessionMessage wrappers on the WebSocket
# bridge; the SSE transport already supplies them. Remove this patch when
# upstream carries the compatibility fix. The patch carries no context lines
# (a context patch would carry upstream's own trailing whitespace into the
# tree), so the grep after it asserts the import landed in the WebSocket
# handler's scope — not merely that it exists.
COPY patches/mcp-bridge.patch /tmp/mcp-bridge.patch
RUN patch -p1 -d /app < /tmp/mcp-bridge.patch \
 && grep -q 'from mcp.shared.session import SessionMessage' /app/mcp_bridge.py \
 && grep -A1 '^        from mcp.shared.session import SessionMessage' /app/mcp_bridge.py \
     | grep -q 'adapter = TypeAdapter(JSONRPCMessage)' \
 && grep -q 'c2s_send.send(SessionMessage(first))' /app/mcp_bridge.py \
 && rm /tmp/mcp-bridge.patch
# The selected image supplies a CA bundle that passes the compromised-root check,
# certifi, Pillow, Brotli, and the Python driver floors. Fail the build if a
# future image regresses any of them. The floors script also imports packaging,
# which ships in the base image; a future image without it fails this build
# loudly at the import.
RUN python - <<'PY'
import importlib.metadata as metadata
from pathlib import Path

import certifi
from packaging.version import Version

certifi_version = Version(metadata.version("certifi"))
pillow_version = Version(metadata.version("pillow"))
for name, floor in (
    ("brotli", "1.2.1"),
    ("playwright", "1.64.1"),
    ("patchright", "1.64.2"),
):
    version = Version(metadata.version(name))
    if version < Version(floor):
        raise SystemExit(f"{name} is too old: {version}")

if certifi_version < Version("2026.10.19"):
    raise SystemExit(f"certifi is too old: {certifi_version}")
if pillow_version < Version("13.0.0"):
    raise SystemExit(f"Pillow is too old: {pillow_version}")

fingerprint = "MIICTjCCAdOgAwIBAgIKPPYHqWhwDtqLhDAKBggqhkjOPQQDAzBr"
for path in (Path("/etc/ssl/certs/ca-certificates.crt"), Path(certifi.where())):
    if fingerprint in path.read_text(encoding="utf-8"):
        raise SystemExit(f"compromised eMudhra CA is still present in {path}")

print(f"certifi {certifi_version}, Pillow {pillow_version}, driver floors and CA bundles clean")
PY
# Playwright ships a patched Node in this image; Patchright still carries an
# older one. Replacing it must preserve the major and never downgrade.
RUN --mount=type=bind,from=driver-node,source=/usr/local/bin/node,target=/tmp/node \
    new="$(/tmp/node --version)" \
 && for driver in patchright; do \
      bundled="$(python -c "from $driver._impl._driver import compute_driver_executable; print(compute_driver_executable()[0])")" \
      && old="$("$bundled" --version)" \
      && [ "${old%%.*}" = "${new%%.*}" ] && [ "$old" != "$new" ] \
      && [ "$(printf '%s\n' "$old" "$new" | sort -V | head -n 1)" = "$old" ] \
      && install -m 755 /tmp/node "$bundled" \
      || { echo "$driver requires a newer replacement in its existing Node major" >&2; exit 1; }; \
    done
# Assert the Node runtimes the security release relies on: Playwright already
# ships a patched Node, and the Patchright replacement must not regress it.
RUN python - <<'PY'
import subprocess
from importlib import import_module

from packaging.version import Version


def node_version(driver):
    exe = import_module(f"{driver}._impl._driver").compute_driver_executable()[0]
    return Version(subprocess.check_output([exe, "--version"], text=True).strip().lstrip("v"))


playwright = node_version("playwright")
patchright = node_version("patchright")
if playwright < Version("26.13.1"):
    raise SystemExit(f"Playwright Node is too old: {playwright}")
if patchright < Version("24.22.3"):
    raise SystemExit(f"Patchright Node is too old: {patchright}")
print(f"Playwright Node {playwright}, Patchright Node {patchright}")
PY
USER appuser
