export const uiPort = 11235

export const packageOutputDir = '/var/lib/crawl4ai/outputs'

// Fixed mountpoint on the subcontainer's own filesystem, never inside a
// package volume and never name-derived, so renaming a volume cannot move it.
// Only the selected volume's dedicated subfolder is mounted here.
export const sharedOutputMountpoint = '/mnt/volumes/output'

// Dedicated subfolder inside a shared output volume. The upstream artifact
// janitor deletes expired regular files and any non-regular entry it can unlink
// directly under CRAWL4AI_ARTIFACT_DIR, so never point it at the volume root.
export const sharedOutputSubfolder = 'crawl4ai'

// Must stay a directory, the one entry type the artifact janitor cannot unlink.
export const sharedOutputMarker = '.managed-by-crawl4ai'

// Select option key for the package-owned volume; never stored in store.json.
export const packageOutputVolumeKey = 'package'
