import vjmap, { Map } from 'vjmap'
import { Component, createApp } from "vue";
import { extendRootApp } from '~/rootApp';

export class VueCompControl {
    container!: HTMLDivElement;
    map!: vjmap.Map;
    options: any
    vueApp: any;
    constructor(options: any = {}) {
        this.options = options;
    }
    _insertControl() {
        this.container = document.createElement("div");
        this.container.classList.add("vjmapgis-ctrl");
        let el = document.createElement('div');
        this.vueApp = createApp(this.options.vueComp, this.options);
        extendRootApp(this.vueApp);
        this.vueApp.mount(el);

        this.container.appendChild(el);
    }
   
    onAdd(map: Map) {
        this.map = map;
        this._insertControl();
       
        return this.container;
    }

    onRemove() {
        this.container.parentNode?.removeChild(this.container);
        this.vueApp?.unmount(); // 移除时卸载组件
    }

    getDefaultPosition() {
        return this.options.position || "top-right";
    }
}

export async function showVueCompControl(map: Map, vueComp: Component, key: string, options: any = {}) {
    let control: any = map.getCustomKeyValue(key);
    const removeControl = () => {
        let ctrl = map.getCustomKeyValue(key);
        if (ctrl) {
            map.removeControl(ctrl);
            map.setCustomKeyValue(key, undefined);
        }
    }
    removeControl(); 
    let prop = {
        ...options,
        context: {
            ...options?.context,
            map,
            removeControl
        },
        vueComp: vueComp,
    }
    control = new VueCompControl(prop);
    // @ts-ignore
    prop.context.control = control
    map.addControl(control);
    map.setCustomKeyValue(key, control);
}
