import vjmap, {MapOptions, Map, Service, GeoBounds, Projection, GeoProjection} from 'vjmap';
import Deferred from '##/utils/deferred';
import { Ref, toRaw, toRef, toRefs, watch } from 'vue';
import { ComponentInternalInstance } from 'vue';

import { DivStyle, MapInput, positionProps, positionPropsUnwrapped, reactiveProps, regularProps } from './types';
import { duplicateEvents, filterObject } from '##/utils/vuehelper';
import conditionalWatch from '##/utils/conditionalWatch';
import { enableAutoResize, enableTouchZoomRotate } from './MapResize';
import { version } from 'os';

// 防抖函数，用于减少高频事件触发
function debounce<T extends (...args: any[]) => any>(fn: T, delay: number): T {
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    return ((...args: any[]) => {
        if (timeoutId) {
            clearTimeout(timeoutId);
        }
        timeoutId = setTimeout(() => {
            fn(...args);
            timeoutId = null;
        }, delay);
    }) as T;
}

// 节流函数，用于限制高频事件的执行频率
function throttle<T extends (...args: any[]) => any>(fn: T, limit: number): T {
    let inThrottle = false;
    return ((...args: any[]) => {
        if (!inThrottle) {
            fn(...args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    }) as T;
}

export const getDivStyle = (props:any):DivStyle =>({
    height: props.height,
    width: props.width,
    '--zoom-logo': props.zoomLogo >= 0.8 ? props.zoomLogo : 1,
});

export const getMapOptions = (props: MapInput, el: any): MapOptions => {
    const opts = filterObject(props, [
        'style',
        'antialias',
        'attributionControl',
        'bearing',
        'bearingSnap',
        'bounds',
        'boxZoom',
        'center',
        'clickTolerance',
        'collectResourceTiming',
        'container',
        'crossSourceCollisions',
        'customAttribution',
        'doubleClickZoom',
        'dragPan',
        'dragRotate',
        'fadeDuration',
        'failIfMajorPerformanceCaveat',
        'fitBoundsOptions',
        'hash',
        'interactive',
        'keyboard',
        'localIdeographFontFamily',
        'logoPosition',
        'maxBounds',
        'maxPitch',
        'maxTileCacheSize',
        'maxZoom',
        'minPitch',
        'minZoom',
        'pitch',
        'pitchWithRotate',
        'preserveDrawingBuffer',
        'refreshExpiredTiles',
        'renderWorldCopies',
        'scrollZoom',
        'touchZoomRotate',
        'trackResize',
        'transformRequest',
        'zoom'
    ]);
    opts.container = el;
    return opts;

};

export const mountMap = async (svc: Service, props:MapInput, vmap:Deferred<Map>, mapContainerRef: Ref<any>, rootContainerRef: Ref<any>) =>
   {
       let error;
       let prj!: GeoProjection;
       if (props.openMapParam && props.openMapParam.mapid) {
            // 打开地图
            let openParam = {
                mapid: props.openMapParam.mapid, // 地图ID
                mapopenway: props.openMapParam.mapopenway ?? vjmap.MapOpenWay.Memory,
                style: props.openMapParam.style !== undefined ? toRaw(props.openMapParam.style) : vjmap.openMapDarkStyle(),// div为深色背景颜色时，这里也传深色背景样式
                version: props.openMapParam.version !== undefined ? props.openMapParam.version : undefined,
                // 如果密码输入回调不传的话，则用默认的prompt弹框为输入密码
                cbInputPassword: props.openMapParam.cbInputPassword
            };
            let res = await svc.openMap(openParam)
            if (res.error) {
                // 如果打开出错
                error = res.error;
            } else {
                // 获取地图的范围
                let mapExtent = vjmap.GeoBounds.fromString(res.bounds);
                prj = new vjmap.GeoProjection(mapExtent);
            }
       } else if (props.mapBounds) {
           prj = new vjmap.GeoProjection(props.mapBounds);
       }

        const element = mapContainerRef.value;
       // 缺省值设置
        const mapOptions = getMapOptions(props, element);
        if (error || !prj) {
            if (!prj) {
                prj = new vjmap.GeoProjection(GeoBounds.fromArray(Projection.EARTH_BOUNDS));
            }
            mapOptions.style = svc.rasterBlankStyle(0, 24);
        } else if (!mapOptions.style) {
            if (props.openMapParam?.mapopenway === vjmap.MapOpenWay.Memory) {
                mapOptions.style = svc.rasterStyle();
            } else {
                mapOptions.style = props.isVectorStyle ? svc.vectorStyle() : svc.rasterStyle();
            }
        }
       let view = svc.currentMapParam()?.view; // 视图初始化
       if (view?.center && props.useInitView) {
            mapOptions.center = view?.center;
            mapOptions.zoom = view?.zoom ?? 0;
            mapOptions.bearing = view?.bearing ?? 0;
       }
       //

       const map = new vjmap.Map(mapOptions);
        if (error) {
            map.setError(error);
        }
        // 地图关联服务对象和坐标系
        map.attach(svc, prj);
        await map.onLoad();
        if (vmap.isPending()) {
            vmap.resolve(map);
        }

        if(props.autoResize){
            enableAutoResize(rootContainerRef, map, props.autoResizeDelay);
        }

        if(props.touchZoomRotate){
            enableTouchZoomRotate(map, toRef(props, 'touchZoomRotate'));
        }
        return error;
    };

export const coordsChanged = (newCoords:[number, number], oldCorrds: [number, number]) =>
    newCoords[0] !== oldCorrds[0] || newCoords[1] !== newCoords[1];


export const updateStyle = (props:any, style:Ref<DivStyle>):void => {
    style.value = getDivStyle(props);
};

export async function mapWatcher(vmap:Deferred<Map>, props:Record<string,any>, propsReactive: reactiveProps){
    const {
        width,
        height,
        bearing,
        maxBounds,
        maxPitch,
        minZoom,
        maxZoom,
        minPitch,
        pitch,
        renderWorldCopies,
        zoom
    } = toRefs(props);

    const { center, flyToOptions } = propsReactive;


    await watchDimensions(vmap, width, height);
    await watchRegular(vmap, { bearing, maxBounds, maxPitch, minPitch, pitch, renderWorldCopies });
    await watchPosition(vmap, { maxZoom, center, flyToOptions, minZoom, zoom });

}


export async function watchDimensions(vmap:Deferred<Map>, width:Ref<string>, height:Ref<string>){
    const map = await vmap.promise;
    watch(width, () => map.resize());
    watch(height, () => map.resize());
}

export async function watchRegular(vmap:Deferred<Map>, refs:regularProps){
    const map = await vmap.promise;
    conditionalWatch(refs.bearing, val => map.setBearing(val));
    conditionalWatch(refs.maxBounds, val => map.setMaxBounds(val));
    conditionalWatch(refs.maxPitch, val => map.setMaxPitch(val));
    conditionalWatch(refs.minPitch, val => map.setMinPitch(val));
    conditionalWatch(refs.pitch, val => map.setPitch(val));
    conditionalWatch(refs.renderWorldCopies, val => map.setRenderWorldCopies(val));
}

export function watchPosition(vmap:Deferred<Map>, refs:positionProps){
    // 使用防抖来减少频繁更新，同时使用 isUpdatingPosition 检查来防止循环
    const debouncedUpdateCenter = debounce((center: any) => {
        if (!isUpdatingPosition()) {
            updateMapPosition(vmap, { center });
        }
    }, 50);

    const debouncedUpdateZoom = debounce((zoom: number) => {
        if (!isUpdatingPosition()) {
            updateMapPosition(vmap, { zoom });
        }
    }, 50);

    conditionalWatch(refs.center as any as [number, number], debouncedUpdateCenter, { deep: true });
    conditionalWatch(refs.flyToOptions, flyToOptions => updateMapPosition(vmap, { flyToOptions }), { deep: true });
    conditionalWatch(refs.maxZoom, maxZoom => updateMapPosition(vmap, { maxZoom }));
    conditionalWatch(refs.minZoom, minZoom => updateMapPosition(vmap, { minZoom }));
    conditionalWatch(refs.zoom, debouncedUpdateZoom);
}

export function watchMapOpenStatus(map: Map, status: Ref<string>) {
    map.on('maperror', () => {
        status.value = map.getError();
    });
    map.on('mapopenstart', () => {
        status.value = "loading";
    });
    map.on('mapopenfinish', () => {
        status.value = "";
    });
}

// 标志：是否正在程序性更新地图位置（防止循环更新）
let _isUpdatingPosition = false;

export function isUpdatingPosition(): boolean {
    return _isUpdatingPosition;
}

export async function updateMapPosition(vmap:Deferred<Map>, posProps: positionPropsUnwrapped){
    const map = await vmap.promise;
    
    // 如果当前正在更新中，跳过以防止循环
    if (_isUpdatingPosition) {
        return;
    }
    
    // 检查当前地图状态是否与目标一致，避免无意义更新
    const currentCenter = map.getCenter();
    const currentZoom = map.getZoom();
    
    const centerChanged = posProps.center && 
        (Math.abs((posProps.center as any)[0] - currentCenter.lng) > 0.0001 || 
         Math.abs((posProps.center as any)[1] - currentCenter.lat) > 0.0001);
    const zoomChanged = posProps.zoom !== undefined && Math.abs(posProps.zoom - currentZoom) > 0.01;
    
    // 如果没有实际变化，不执行更新
    if (!centerChanged && !zoomChanged && !posProps.flyToOptions) {
        return;
    }
    
    _isUpdatingPosition = true;
    
    try {
        const opts = posProps.flyToOptions
            ? filterObject(posProps.flyToOptions, ['curve', 'maxDuration', 'minZoom', 'screenSpeed', 'speed'])
            : {};

        if(posProps.center)
            opts.center = posProps.center;
        if(posProps.zoom)
            opts.zoom = posProps.zoom;

        // 如果没有指定 flyToOptions，使用 jumpTo 代替 flyTo 以减少中间状态事件
        if (!posProps.flyToOptions || Object.keys(posProps.flyToOptions).length === 0) {
            map.jumpTo(opts);
        } else {
            map.flyTo(opts);
        }
    } finally {
        // 延迟重置标志，给地图足够时间完成更新
        setTimeout(() => {
            _isUpdatingPosition = false;
        }, 150);
    }
}

export const MapEvents = [
    'boxzoomstart',
    'click',
    'contextmenu',
    'data',
    'dataloading',
    'dblclick',
    'drag',
    'dragend',
    'dragstart',
    'error',
    'idle',
    'load',
    'mousedown',
    'mouseenter',
    'mouseleave',
    'mousemouve',
    'mouseout',
    'mouseover',
    'mouseup',
    'move',
    'moveend',
    'movestart',
    'pitch',
    'pitchend',
    'pitchstart',
    'remove',
    // 'render',
    'resize',
    'rotate',
    'rotateend',
    'rotatestart',
    'sourcedata',
    'sourcedataloading',
    'styledata',
    'styledataloading',
    'styleimagemissing',
    'touchcancel',
    'touchend',
    'touchstart',
    'webglcontextlost',
    'webglcontextrestored',
    'wheel',
    'zoom',
    'zoomend',
    'zoomstart'
];
export const MapEmits = [
    ...MapEvents,
    'update:center',
    'update:flyToOptions',
    'update:zoom',
    'update:pitch',
    'update:bearing',
    'loaded',
    'maperror',
    'mapopenstart',
    'mapopenfinish'
];

// 高频事件列表，这些事件不应该通过 Vue emit 转发
const HighFrequencyEvents = [
    'wheel',
    'zoom',
    'zoomstart',
    'move',
    'movestart',
    'drag',
    'rotate',
    'rotatestart',
    'pitch',
    'pitchstart',
    'mousemouve',
    'mousedown',
    'mouseup',
    'touchstart',
    'touchend',
    'touchcancel'
];

// 过滤掉高频事件，只保留低频事件
const LowFrequencyMapEvents = MapEvents.filter(e => !HighFrequencyEvents.includes(e));

export const registerMapEvents = async (vmap:Deferred<Map>, instance:ComponentInternalInstance) => {
    const map = await vmap.promise;
    
    // 只转发低频事件，避免高频事件导致性能问题
    duplicateEvents<Map>(map, instance, LowFrequencyMapEvents);
    instance.emit('loaded', map);

    // 使用防抖来减少更新频率，防止在快速缩放时触发过多更新
    const debouncedEmitZoom = debounce((zoom: number, center: number[]) => {
        instance.emit('update:zoom', zoom);
        instance.emit('update:center', center);
    }, 100);

    const debouncedEmitCenter = debounce((center: number[]) => {
        instance.emit('update:center', center);
    }, 100);

    const debouncedEmitPitch = debounce((pitch: number) => {
        instance.emit('update:pitch', pitch);
    }, 100);

    const debouncedEmitBearing = debounce((bearing: number) => {
        instance.emit('update:bearing', bearing);
    }, 100);

    map.on('zoomend', evt => {
        debouncedEmitZoom(evt.target.getZoom(), evt.target.getCenter().toArray());
    });

    map.on('dragend', evt => {
        debouncedEmitCenter(evt.target.getCenter().toArray());
    });

    map.on('pitchend', evt => {
        debouncedEmitPitch(evt.target.getPitch());
    });

    map.on('rotateend', evt => {
        debouncedEmitBearing(evt.target.getBearing());
    });

};


