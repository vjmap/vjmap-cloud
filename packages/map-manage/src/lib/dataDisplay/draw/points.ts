import { i18n } from '~/i18n'
import { markerButtons } from './points/marker'
import { symbolButtons } from './points/symbol'
import { textButtons } from './points/text'
import { animateMarkerButtons } from './points/animateMarker'

const withName = (arr: { nameKey: string; click: (e: any) => void }[]) =>
  arr.map(b => ({ ...b, name: i18n.global.t(b.nameKey) }))

export const usePoints = () => {
    return {
        pointButtons: [
            ...withName(markerButtons),
            ...withName(symbolButtons),
            ...withName(textButtons),
            ...withName(animateMarkerButtons)
        ]
    }
}