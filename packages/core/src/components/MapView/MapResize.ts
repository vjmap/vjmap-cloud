import { Map } from 'vjmap';
import { getCurrentInstance, reactive, Ref, UnwrapRef, watch } from 'vue';

// 节流函数，用于限制 resize 回调的执行频率
function throttle<T extends (...args: any[]) => any>(fn: T, limit: number): T {
    let inThrottle = false;
    let lastArgs: any[] | null = null;
    return ((...args: any[]) => {
        if (!inThrottle) {
            fn(...args);
            inThrottle = true;
            setTimeout(() => {
                inThrottle = false;
                // 如果在节流期间有新的调用，执行最后一次
                if (lastArgs) {
                    fn(...lastArgs);
                    lastArgs = null;
                }
            }, limit);
        } else {
            lastArgs = args;
        }
    }) as T;
}

export function enableAutoResize(rootContainerRef:Ref<HTMLElement | null>, map:Map, autoResizeDelay?: number){
    if((window as any).ResizeObserver){
        enableAutoResizeWithResizeObserver(rootContainerRef, map);
    } else {
        const containerSize = enableAutoResizeWithEventListener(rootContainerRef, autoResizeDelay);
        watch(containerSize, () => {
            map.resize();
        });
    }
}

export function enableTouchZoomRotate(map:Map, touchZoomRotate: Ref<boolean>){
    if(touchZoomRotate.value)
        map.touchZoomRotate.enable();

    watch(touchZoomRotate, val => {
        if(val)
            map.touchZoomRotate.enable();
        else
            map.touchZoomRotate.disable();
    });
}

export function enableAutoResizeWithResizeObserver(rootContainerRef:Ref<HTMLElement | null>, map:Map){
    if(!rootContainerRef.value)
        throw new Error('Could not enable auto-resize because root container could not be found');

    // 使用节流来减少 resize 回调的执行频率，避免频繁调用 map.resize()
    const throttledResize = throttle(() => map.resize(), 100);
    const observer = new (window as any).ResizeObserver(throttledResize);
    observer.observe(rootContainerRef.value);
}


export function enableAutoResizeWithEventListener(watchedRef:Ref<HTMLElement | null>, autoResizeDelay?: number):UnwrapRef<DOMRect> {
    const instance = getCurrentInstance();
    let result:UnwrapRef<DOMRect> = reactive(new DOMRect(0,0,0,0).toJSON());

    if(instance){
        let boundingBox:DOMRect = watchedRef.value
            ? watchedRef.value.getBoundingClientRect()
            : new DOMRect(0,0,0,0);


        addEventListener('resize', val => {
            setTimeout(() => {
                if(watchedRef.value){
                    const newBoundingBox = watchedRef.value.getBoundingClientRect().toJSON();
                    const boundingBoxHasChanged = boundingBox.width !== newBoundingBox.width || boundingBox.height !== newBoundingBox.height;
                    boundingBox = newBoundingBox;

                    if(boundingBoxHasChanged)
                        Object.assign(result,newBoundingBox);
                }
            }, autoResizeDelay || 0);
        });
    }

    return result;
}
