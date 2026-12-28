FROM node:24.24.0-bookworm-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202 AS driver-node
FROM unclecode/crawl4ai:0.9.7@sha256:4164cb5aa9e5541c9ed1ddc68e76080c6faf1224e0f3594fca1aedaaacf7be8c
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
COPY patches/playground-stream.patch /tmp/playground-stream.patch
# The image's playground marks every stream close as success. The patch makes
# both views require the completion record; assert the changed blocks landed
# in the intended functions before the build can pass.
RUN patch --batch --forward --fuzz=0 -p1 -d /app < /tmp/playground-stream.patch \
 && rm /tmp/playground-stream.patch
RUN python - <<'PY'
from pathlib import Path

text = Path('/app/static/playground/index.html').read_text(encoding='utf-8')


def block(start, end):
    i = text.index(start)
    j = text.index(end, i)
    return text[i:j]


helper = block(
    'async function readCrawlStream(response, onText) {',
    '// Main run function',
)
for snippet in (
    'const reader = response.body.getReader();',
    'const decoder = new TextDecoder();',
    'decoder.decode(value, { stream: !done })',
    "pending = done ? '' : lines.pop();",
    "parseError = 'Invalid crawl stream record';",
    'if (parseError || done) break;',
    "last?.status === 'completed'",
    "const error = parseError || (last?.status === 'completed'",
    'return { error, peakMemory };',
):
    if snippet not in helper:
        raise SystemExit(f'playground stream patch missing in helper: {snippet}')

normal = block(
    'const { error, peakMemory } = await readCrawlStream(response, (chunk) => {',
    '} else {\n                    // Regular request',
)
for snippet in (
    'text += chunk;',
    "updateStatus(error ? 'error' : 'success', time, null, peakMemory);",
    'error ? `${error}\\n\\n${text}` : text',
):
    if snippet not in normal:
        raise SystemExit(f'playground stream patch missing in normal view: {snippet}')

stress = block(
    'const processBatch = async (batch, index) => {',
    '// Event listeners',
)
for snippet in (
    'const stream = await readCrawlStream(response, () => {});',
    'memory = stream.peakMemory;',
    'if (stream.error) {',
    'peakMemory = Math.max(peakMemory, memory || 0);',
    'throw new Error(stream.error);',
    'completed += batch.length;',
    'completedBatches++;',
    'const failedBatches = chunks.length - completedBatches;',
):
    if snippet not in stress:
        raise SystemExit(f'playground stream patch missing in stress view: {snippet}')
if stress.index('memory = stream.peakMemory;') > stress.index('if (stream.error) {'):
    raise SystemExit('playground stress peak-memory assignment must precede error check')
if stress.index('peakMemory = Math.max(peakMemory, memory || 0);') > stress.index(
    'throw new Error(stream.error);'
):
    raise SystemExit('playground stress must update peak memory before throwing')
if text.count('completed += batch.length;') != 1:
    raise SystemExit('playground stress completion counter must occur exactly once')
print('playground stream patch assertions passed')
PY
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
# Playwright ships its patched Node (v26.15.1) in this image; Patchright still
# carries an older one (v24.22.1). Replacing it must preserve the major and
# never downgrade.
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
