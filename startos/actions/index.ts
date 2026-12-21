import { sdk } from '../sdk'
import { setApiToken } from './setApiToken'
import { setOutputVolume } from './setOutputVolume'

export const actions = sdk.Actions.of()
  .addAction(setApiToken)
  .addAction(setOutputVolume)
