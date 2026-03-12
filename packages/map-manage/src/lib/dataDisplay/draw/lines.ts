import { i18n } from '~/i18n'
import { polylineButtons } from './lines/polyline'
import { routeButtons } from './lines/route'

const withName = (arr: { nameKey: string; click: (e: any) => void }[]) =>
  arr.map(b => ({ ...b, name: i18n.global.t(b.nameKey) }))

export const useLines = () => {
    return {
        lineButtons: [
            ...withName(polylineButtons),
            ...withName(routeButtons)
        ]
    }
}