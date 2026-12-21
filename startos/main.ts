import { i18n } from './i18n'
import { sdk } from './sdk'
import { storeJson } from './fileModels/store.json'
import {
  packageOutputDir,
  sharedOutputMarker,
  sharedOutputMountpoint,
  sharedOutputSubfolder,
  uiPort,
} from './utils'

type SharedOutputProblem = 'missing' | 'readonly' | 'unavailable' | 'unusable'

export const main = sdk.setupMain(async ({ effects }) => {
  console.info(i18n('Starting Crawl4AI'))

  const apiToken = await storeJson.read((s) => s.apiToken).const(effects)
  const outputVolumeId = await storeJson
    .read((s) => s.outputVolumeId)
    .const(effects)

  // Never mount over /home/appuser/.cache — the Playwright browsers are baked
  // in there and an empty mount shadows them.
  const mounts = sdk.Mounts.of().mountVolume({
    volume: sdk.volumes.main,
    subpath: 'outputs',
    mountpoint: packageOutputDir,
    readonly: false,
  })

  const fixPermissionsSub = sdk.SubContainer.of(
    effects,
    { imageId: 'crawl4ai' },
    mounts,
    'crawl4ai-fixperms',
  )

  let sharedOutput:
    | { mounted: true; name: string }
    | { mounted: false; name?: string; problem: SharedOutputProblem }
    | null = null
  let grantToMount: { id: string; name: string } | null = null

  if (outputVolumeId) {
    // Reactive read: a grant change re-runs setupMain and restarts the service.
    const grants = await sdk.getSharedVolumes(effects).const()
    const grant = grants.find((candidate) => candidate.id === outputVolumeId)
    if (!grant) {
      sharedOutput = { mounted: false, problem: 'missing' }
    } else if (grant.readonly) {
      sharedOutput = { mounted: false, name: grant.name, problem: 'readonly' }
    } else {
      const outcome = await sdk.SubContainer.withTemp(
        effects,
        { imageId: 'crawl4ai' },
        null,
        'crawl4ai-shared-prep',
        async (sub) => {
          const prepare = await sub.tryMountSharedVolume({
            id: grant.id,
            mountpoint: sharedOutputMountpoint,
            readonly: false,
          })
          if (prepare.kind === 'unavailable') return 'unavailable' as const
          const dir = `${sharedOutputMountpoint}/${sharedOutputSubfolder}`
          const script = [
            'set -eu',
            `dir=${dir}`,
            `marker="$dir/${sharedOutputMarker}"`,
            'if [ -L "$dir" ]; then echo "refusing symlink at $dir" >&2; exit 41; fi',
            'if [ -e "$dir" ] && [ ! -d "$dir" ]; then echo "not a directory: $dir" >&2; exit 42; fi',
            'if [ -d "$dir" ] && { [ -L "$marker" ] || [ ! -d "$marker" ]; }; then',
            '  entries=$(find "$dir" -mindepth 1 -maxdepth 1 -print -quit) || { echo "cannot list $dir" >&2; exit 46; }',
            '  if [ -n "$entries" ]; then echo "refusing $dir: it holds entries the package did not create" >&2; exit 45; fi',
            'fi',
            'mkdir -p "$dir"',
            'if [ -L "$dir" ] || [ ! -d "$dir" ]; then echo "not a directory: $dir" >&2; exit 43; fi',
            'mkdir -p "$marker"',
            ...(grant.kind === 'network'
              ? []
              : ['chown -h appuser:appuser "$dir"']),
            'if [ -L "$dir" ] || [ ! -d "$dir" ]; then echo "not a directory: $dir" >&2; exit 44; fi',
          ].join('\n')
          const result = await sub.exec(['sh', '-c', script], {
            user: 'root',
            timeout: 15_000,
          })
          if (result.exitCode === 0) return 'prepared' as const
          console.error(
            `Shared output preparation failed for ${grant.name} (exit ${String(result.exitCode)}${result.timedOutAfter ? `, timed out after ${result.timedOutAfter}ms` : ''}): ${String(result.stderr).trim()}`,
          )
          return 'unusable' as const
        },
      )
      if (outcome === 'prepared') {
        grantToMount = { id: grant.id, name: grant.name }
      } else {
        sharedOutput = { mounted: false, name: grant.name, problem: outcome }
      }
    }
  }

  const daemonSub = sdk.SubContainer.of(
    effects,
    { imageId: 'crawl4ai' },
    mounts,
    'crawl4ai-sub',
  )

  if (grantToMount) {
    const outcome = await daemonSub.tryMountSharedVolume({
      id: grantToMount.id,
      mountpoint: sharedOutputMountpoint,
      subpath: sharedOutputSubfolder,
      readonly: false,
    })
    sharedOutput =
      outcome.kind === 'mounted'
        ? { mounted: true, name: grantToMount.name }
        : { mounted: false, name: grantToMount.name, problem: 'unavailable' }
  }

  const usingSharedVolume = sharedOutput?.mounted === true

  return sdk.Daemons.of(effects)
    .addOneshot('fix-permissions', {
      subcontainer: fixPermissionsSub,
      exec: {
        // The package subpath arrives root-owned; the server writes it as
        // appuser.
        command: [
          'sh',
          '-c',
          `chown -R appuser:appuser ${packageOutputDir} && chmod 700 ${packageOutputDir}`,
        ],
        user: 'root',
      },
      requires: [],
    })
    .addDaemon('crawl4ai', {
      subcontainer: daemonSub,
      exec: {
        // entrypoint.sh execs supervisord, which has to be PID 1.
        command: sdk.useEntrypoint(),
        runAsInit: true,
        env: {
          CRAWL4AI_API_TOKEN: apiToken ?? '',
          CRAWL4AI_ARTIFACT_DIR: usingSharedVolume
            ? sharedOutputMountpoint
            : packageOutputDir,
          PYTHON_ENV: 'production',
        },
      },
      ready: {
        display: i18n('Web Interface'),
        gracePeriod: 60_000,
        fn: () =>
          sdk.healthCheck.checkWebUrl(
            effects,
            `http://127.0.0.1:${uiPort}/health`,
            {
              successMessage: i18n('The web interface is ready'),
              errorMessage: i18n('The web interface is not ready'),
            },
          ),
      },
      requires: ['fix-permissions'],
    })
    .addHealthCheck('shared-volume', () =>
      outputVolumeId
        ? {
            ready: {
              display: i18n('Shared Output Volume'),
              gracePeriod: 0,
              trigger: sdk.trigger.onceTrigger,
              fn: () => {
                if (sharedOutput?.mounted) {
                  return {
                    result: 'success' as const,
                    message: i18n(
                      'Using shared volume ${name} (folder crawl4ai)',
                      { name: sharedOutput.name },
                    ),
                  }
                }
                if (sharedOutput?.problem === 'readonly') {
                  return {
                    result: 'failure' as const,
                    message: i18n(
                      '${name} is granted read-only; using the package volume',
                      { name: sharedOutput.name ?? '' },
                    ),
                  }
                }
                if (sharedOutput?.problem === 'unavailable') {
                  return {
                    result: 'failure' as const,
                    message: i18n(
                      '${name} is not available; using the package volume',
                      { name: sharedOutput.name ?? '' },
                    ),
                  }
                }
                if (sharedOutput?.problem === 'unusable') {
                  return {
                    result: 'failure' as const,
                    message: i18n(
                      '${name} is not usable (the crawl4ai folder could not be prepared); using the package volume',
                      { name: sharedOutput.name ?? '' },
                    ),
                  }
                }
                return {
                  result: 'failure' as const,
                  message: i18n(
                    'The selected shared volume is no longer granted; using the package volume',
                  ),
                }
              },
            },
            requires: [],
          }
        : null,
    )
})
