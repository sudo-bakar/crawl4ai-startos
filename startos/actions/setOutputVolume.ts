import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { packageOutputVolumeKey } from '../utils'

export const setOutputVolume = sdk.Action.withInput(
  'set-output-volume',
  {
    name: i18n('Set Output Volume'),
    description: i18n(
      'Choose where Crawl4AI stores screenshot and PDF artifacts. Changing it restarts the service; existing artifacts are not moved.',
    ),
    warning: null,
    allowedStatuses: 'any',
    group: null,
    visibility: 'enabled',
  },
  sdk.InputSpec.of({
    volume: sdk.Value.dynamicSelect(async ({ effects }) => {
      const grants = await sdk.getSharedVolumes(effects).once()
      const stored = await storeJson.read((s) => s.outputVolumeId).once()
      const values: Record<string, string> = {
        [packageOutputVolumeKey]: i18n('Package volume (default)'),
      }
      const disabled: string[] = []
      for (const grant of grants) {
        values[grant.id] =
          grant.availability === 'unavailable'
            ? i18n('${name} (unavailable)', { name: grant.name })
            : grant.name
        if (grant.readonly) disabled.push(grant.id)
      }
      if (stored && !(stored in values)) {
        values[stored] = i18n('${id} (not granted)', { id: stored })
        disabled.push(stored)
      }
      return {
        name: i18n('Output Volume'),
        description: i18n(
          'Pick the package volume or a shared volume granted read/write to Crawl4AI. Artifacts go in a crawl4ai folder on a shared volume and still expire after an hour.',
        ),
        default: packageOutputVolumeKey,
        values,
        disabled: disabled.length ? disabled : false,
      }
    }),
  }),
  async ({ effects }) => {
    const stored = await storeJson.read((s) => s.outputVolumeId).once()
    return {
      volume: stored ?? packageOutputVolumeKey,
    }
  },
  async ({ effects, input }) => {
    const previous = await storeJson.read((s) => s.outputVolumeId).once()
    if (input.volume === packageOutputVolumeKey) {
      await storeJson.merge(effects, { outputVolumeId: undefined })
      return
    }
    const grants = await sdk.getSharedVolumes(effects).once()
    const grant = grants.find((candidate) => candidate.id === input.volume)
    if (!grant) {
      throw new Error(
        i18n('The selected volume is not a shared volume granted to Crawl4AI'),
      )
    }
    if (grant.readonly) {
      throw new Error(
        i18n(
          'The selected shared volume is granted read-only; artifacts cannot be written to it',
        ),
      )
    }
    await storeJson.merge(effects, { outputVolumeId: grant.id })
    // Re-applying the same selection writes an identical store, which does not
    // trigger the reactive watch. Force main to re-run so preparation retries.
    if (previous === grant.id) {
      await effects.restart()
    }
  },
)
