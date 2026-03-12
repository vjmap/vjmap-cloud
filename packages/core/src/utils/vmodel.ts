import { getCurrentInstance, Ref, ref, UnwrapRef, watch } from 'vue';
import equal from 'fast-deep-equal';
import { isPrimitive } from './refForClasses';


export default function <T, U=Ref<T> | UnwrapRef<T>>(propertyValue:Record<string,any>, eventName:string|string[] = 'change', modelName='value'):U{
    const instance = getCurrentInstance();
    const eventNames = eventName instanceof Array
        ? eventName
        : [eventName];

    if(!instance)
        throw new Error('vmodel: Instance not found');

    const internal = ref(instance.props[modelName] || propertyValue);

    for(const eventName of eventNames)
        watch(internal, _val => {
            instance.emit(eventName, internal.value);
        });

    // 优化：只监听特定属性，而不是整个 props 对象
    // 这可以大幅减少在频繁更新时的不必要响应
    watch(
        () => instance.props[modelName],
        (newVal: any) => {
            if(isPrimitive(newVal)
                ? newVal !== internal.value
                : !equal(newVal, internal.value)
            )
                internal.value = newVal as UnwrapRef<T>;
        },
        { deep: !isPrimitive(instance.props[modelName]) }
    );

    return internal as any;
}
