import * as highlighter from './highlighter'
import { GLOBALS } from '../../lib/injected'

Object.assign(globalThis, { [GLOBALS.highlighter]: highlighter })
