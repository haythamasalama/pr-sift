import * as sets from './iconSets'
import { GLOBALS } from '../../lib/injected'

Object.assign(globalThis, { [GLOBALS.icons]: sets })
