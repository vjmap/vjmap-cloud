import { i18n } from '~/i18n'
import { polygonButtons } from './polygon/polygon'
import { extrusionButtons } from './polygon/extrusion'

const withName = (arr: { nameKey: string; click: (e: any) => void }[]) =>
  arr.map(b => ({ ...b, name: i18n.global.t(b.nameKey) }))

export const usePolygons = () => {
    return {
        polygonButtons: [
            ...withName(polygonButtons),
            ...withName(extrusionButtons)
        ]
    }
}
