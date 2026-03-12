import vjmap, { Map } from 'vjmap'
// 增加高德地图底图
export const addGaodeMap = (map: Map, crs: string, lon: number, transform: string | undefined, isRoadway: boolean) => {
    let b = map.getMapExtent();
    const tileUrl = map.getService().webMapUrl({
        tileCrs: "gcj02",
        tileUrl: isRoadway ? [
             "https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}"
        ] :
        /* 如果用影像 */ 
        [
            "https://webst0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=6&x={x}&y={y}&z={z}",
            "https://webst0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}"
        ],
        tileSize: 256,
        tileRetina: 1,
        // @ts-ignore
        tileMaxZoom: 18,
        tileShards: "1,2,3,4",
        tileToken: "",
        tileFlipY: false,
        // @ts-ignore
        mapbounds: JSON.stringify([b.min.x,b.min.y,b.max.x,b.max.y]),
        // @ts-ignore
        srs:  crs ? (lon >= 100 /*输入的是EPSG代号，不是X前两位*/ ? ("EPSG:" + lon) : vjmap.transform.getEpsgParam(crs, lon).epsg) : "EPSG:3857",
        // 如果图x只有6位，没有带系。需要在坐标转换前平移下带系  https://blog.csdn.net/thinkpang/article/details/124172626
        fourParameterBefore: transform
    })

    map.addSource('web-gaode-source', {
        'type': 'raster',
        'tiles': [
            tileUrl
        ],
        'tileSize': 256
    });
    map.addLayer({
            'id': 'web-gaode-layer',
            'type': 'raster',
            'source': 'web-gaode-source',
            'paint': { "raster-opacity": 1 }
        }
    );
    let layers = map.getStyle().layers;
    // 把这个图层放至所有图层的最下面
    // @ts-ignore
    map.moveLayer('web-gaode-layer', layers[0].id);
}

// 增加天地图图底图
export const addTiandituMap = (map: Map, crs: string, lon: number, transform: string | undefined, isRoadway: boolean) => {
    let b = map.getMapExtent();
    const tileUrl = map.getService().webMapUrl({
        tileCrs: "wgs84",
        tileUrl: [
            isRoadway ? "https://t{s}.tianditu.gov.cn/DataServer?T=vec_w&X={x}&Y={y}&L={z}&tk={t}" :
                /* 如果用影像 */"https://t{s}.tianditu.gov.cn/DataServer?T=img_w&X={x}&Y={y}&L={z}&tk={t}",
            "https://t{s}.tianditu.gov.cn/DataServer?T=cva_w&X={x}&Y={y}&L={z}&tk={t}"
        ],
        tileSize: 256,
        tileRetina: 1,
        tileMaxZoom: 18,
        tileShards: "1,2,3,4,5,6",
        // @ts-ignore
        tileToken: "6d53378dc5f7dbef8d84ffdd2b54139b",
        tileFlipY: false,
        // @ts-ignore
        mapbounds: JSON.stringify([b.min.x,b.min.y,b.max.x,b.max.y]),
        // @ts-ignore
        srs:  crs ? (lon >= 100 /*输入的是EPSG代号，不是X前两位*/ ? ("EPSG:" + lon) : vjmap.transform.getEpsgParam(crs, lon).epsg) : "EPSG:3857",
        // 如果图x只有6位，没有带系。需要在坐标转换前平移下带系  https://blog.csdn.net/thinkpang/article/details/124172626
        fourParameterBefore: transform
    })
    map.addSource('web-tdt-source', {
        'type': 'raster',
        'tiles': [
            tileUrl
        ],
        'tileSize': 256
    });
    map.addLayer({
            'id': 'web-tdt-layer',
            'type': 'raster',
            'source': 'web-tdt-source',
            'paint': { "raster-opacity": 1 }
        }
    );
    let layers = map.getStyle().layers;
    // 把这个图层放至所有图层的最下面
    // @ts-ignore
    map.moveLayer('web-tdt-layer', layers[0].id);
}

// 移除互联网地图所有图层
export const removeWebMapLayer = (map: Map)=> {
    // 删除source及source下面的所有图层
    map.removeSourceEx(['web-gaode-source', 'web-tdt-source'])
}