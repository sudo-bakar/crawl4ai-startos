import { FileHelper, z } from '@start9labs/start-sdk'
import { sdk } from '../sdk'

const shape = z.looseObject({
  // Empty leaves the upstream entrypoint binding gunicorn to loopback only.
  apiToken: z.string().optional().catch(undefined),
  // Stable ID of the selected read/write shared output volume; absent means
  // the package's own outputs subpath.
  outputVolumeId: z.string().optional().catch(undefined),
})

export const storeJson = FileHelper.json(
  { base: sdk.volumes.main, subpath: 'store.json' },
  shape,
)
