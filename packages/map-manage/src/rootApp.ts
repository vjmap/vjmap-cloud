import { App } from 'vue';
import router from './router'
import components from '~/components'
import 'element-plus/dist/index.css'
import ElementPlus from "element-plus";
import store from '~/store'
import 'virtual:svg-icons-register'
import dialog from '~/lib/dialog';
import { i18n } from '~/i18n';

export const extendRootApp = (app: App) => {
    app.use(i18n)
    app.use(store)
    app.use(router)
    app.use(dialog)
    app.use(ElementPlus)
    app.use(components)
};