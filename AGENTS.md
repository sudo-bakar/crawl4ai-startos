# AGENTS.md

This is a StartOS service-package repository — it builds a `.s9pk` for StartOS.

Develop it inside a StartOS packaging workspace created by `start-cli s9pk init-workspace`,
which provides the packaging guide and agent context one level up. If you're reading this in a
bare clone with no workspace, the full guide is at <https://docs.start9.com/packaging>.

## This repo

- **Never mount anything at `/home/appuser/.cache`.** The image bakes the Playwright browsers there, and a mount shadows them so no worker can launch Chromium.
- **Never chown or chmod anything on a shared volume but the package's own `crawl4ai` folder.** The rest belongs to the user and to the other services granted the volume.
