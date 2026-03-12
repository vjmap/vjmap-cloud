import { i18n } from '~/i18n'
import { featuresButtons } from './collections/features'
import { threeButtons } from './collections/three'

const withName = (arr: { nameKey: string; click: (e: any) => void }[]) =>
  arr.map(b => ({ ...b, name: i18n.global.t(b.nameKey) }))

export const useCollections = () => {
    return {
        collButtons: [
           ...withName(featuresButtons),
           ...threeButtons,
        ]
    }
}