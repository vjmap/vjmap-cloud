import vjmap from 'vjmap'
export const createMap = (containerDivId: string, svc: vjmap.Service, tileUrl: string) => {
    let containerDiv = document.getElementById(containerDivId);
    // 先删除父容器下面的所有元素
    // @ts-ignore
    containerDiv.innerHTML = "";
    // 生成地图随机id
    let mapDivId = "map_" + vjmap.RandomID();
    let mapDiv = document.createElement('div');
    mapDiv.id = mapDivId;
    mapDiv.style.width = "100%";
    mapDiv.style.height = "100%";
    containerDiv?.append(mapDiv);
    // 创建地图对象
    // 根据地图范围建立经纬度投影坐标系
    let prj = new vjmap.LnglatProjection();

    // 地图对象
    let map = new vjmap.Map({
        container: mapDivId, // DIV容器ID
        style: {
            version: svc.styleVersion(),
            sources: {
                webmap: {
                    type: 'raster',
                    tiles: [tileUrl],
                }
            },
            layers: [{
                id: 'webmaplayer',
                type: 'raster',
                source: 'webmap',
            }]
        },
        center: prj.toLngLat([116.3912, 39.9073]),
        zoom: 5,
        maxZoom: 18,
        pitch: 0,
        renderWorldCopies: false // 不显示多屏地图
    });

    // 关联服务对象和投影对象
    map.attach(svc, prj);
    return map;
}

export const getWebTileUrl = (isGaode: boolean, isRoadway: boolean) => {
    if (isGaode) {
        // 高德
       return {
            tileCrs: "gcj02",
            tileUrl: isRoadway ? "https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}" :
            /* 如果用影像 */ ["https://webst0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=6&x={x}&y={y}&z={z}",
            "https://webst0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}"],
            tileSize: 256,
            tileRetina: 1,
            tileShards: "1,2,3,4",
            tileToken: "",
            tileFlipY: false
        };
    } else {
        // 天地图
        return {
            tileCrs: "wgs84",
            tileUrl: [
                isRoadway ? "https://t{s}.tianditu.gov.cn/DataServer?T=vec_w&X={x}&Y={y}&L={z}&tk={t}" :
                    /* 如果用影像 */"https://t{s}.tianditu.gov.cn/DataServer?T=img_w&X={x}&Y={y}&L={z}&tk={t}",
                "https://t{s}.tianditu.gov.cn/DataServer?T=cva_w&X={x}&Y={y}&L={z}&tk={t}"
            ],
            tileSize: 256,
            tileRetina: 1,
            tileShards: "1,2,3,4,5,6",
            // @ts-ignore
            tileToken: "6d53378dc5f7dbef8d84ffdd2b54139b",
            tileFlipY: false
        };
    }
}