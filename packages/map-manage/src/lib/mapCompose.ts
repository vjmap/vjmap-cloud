import vjmap, { Map, Draw, IWmsTileUrl } from 'vjmap'
import { ElMessage } from 'element-plus';
import { showError } from '~/utils/ui';
import { dialog } from '~/lib/dialog';
import processMap from '~/views/Dialog/processMap.vue'
import { i18n } from '~/i18n';

const t = (key: string) => i18n.global.t(key) as string;

// 在地图上选择范围，然后生成新的地图
export async function clipBoundsCreateMap(map: Map) {
    // 先在地图上绘制一个矩形,做为裁剪区域
    let res = await Draw.actionDrawRectangle(map);
    if (res.cancel) {
        return {
            status: false,
            error: "cancal"
        };// 取消操作
    }
    // 获取所绘制的坐标
    let rectCoord = map.fromLngLat(res.features[0].geometry.coordinates[0]);
    // 取左下角和右下角两个点
    let clipbounds: [number, number, number, number] = [rectCoord[0].x, rectCoord[0].y, rectCoord[2].x, rectCoord[2].y];
    let curMapParam = map.getService().currentMapParam();

    ElMessage({
        type: 'success',
        message: t('mapCompose.processing'),
    })

    let rsp = await map.getService().composeNewMap([
        {
            mapid: curMapParam?.mapid ?? "",
            version: curMapParam?.version,
            clipbounds: clipbounds // 要裁剪的范围
        }
    ])
    return rsp;
}

// 创新一个新的地图对象
export const createNewMap = async (containerDivId: string, svc: vjmap.Service) => {
    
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
    svc.setCurrentMapParam({
        darkMode: true // 由于没有打开过图，所以主动设置黑色模式
    })
    // 先随便设置一个范围吧。后面再更改
    let mapBounds = '[-10000,-10000,10000,10000]'
    let mapExtent = vjmap.GeoBounds.fromString(mapBounds);
    // 建立坐标系
    let prj = new vjmap.GeoProjection(mapExtent);

    // 新建地图对象
    let map = new vjmap.Map({
        container: mapDiv, // container ID
        style: {
            version: svc.styleVersion(),
            glyphs: svc.glyphsUrl(),
            sources: {},
            layers: []
        },// 矢量瓦片样式
        center: [0,0], // 中心点
        zoom: 2,
        renderWorldCopies: false
    });
    // 地图关联服务对象和坐标系
    map.attach(svc, prj);
    // 使地图全部可见
    map.fitMapBounds();
    await map.onLoad();
    map.addControl(new vjmap.NavigationControl());
    map.addControl(new vjmap.MousePositionControl({showZoom: true}));

    /* 可以初始化打开的图
    await map.switchMap({
        mapid: "sys_zp",
        style: vjmap.openMapDarkStyle()
    });*/
    return map;
}

export interface IAddMapLayer {
    mapid: string
    version: string
    layers: string[]
}

// 增加wms图层，返回叠加范围是否有效或无效
export const addWmsLayer = async (map: Map, maps: IAddMapLayer[], isSetZoomMin?: boolean, sourceId?: string, layerId?: string): Promise<boolean> => {
    let mapIds = [];
    let layers = [];
    let versions = [];
    let svc = map.getService();
    let bounds = new vjmap.GeoBounds()
    let oldBoundsWidth = 0.0;
    let isBoundsValid = true;
    for(let m of maps) {
        let mid = m.mapid;
        mapIds.push(mid);
        versions.push(m.version || "_"); // "_"表示是最新版本
        let meta = await svc.metadata(mid);

        // 更新范围，求出最大的图形范围
        bounds.updateByBounds(vjmap.GeoBounds.fromString(meta.bounds));

        if (oldBoundsWidth > 0 && (bounds.width() / oldBoundsWidth > 50.0 || oldBoundsWidth / bounds.width() > 50.0)) {
            // 如果范围比大50倍以上，可以认定为无效
            isBoundsValid = false;
        }
        oldBoundsWidth = bounds.width();// 记录这次的

        let layerIndexs;
        if (m.layers) {
            // 如果有图层设置，需要把图层名称转换为图层索引
            layerIndexs = [];
            for(let i = 0; i < m.layers.length; i++) {
                let idx = meta.layers.findIndex((e: any) => e.name === m.layers[i] )
                if (idx >= 0) layerIndexs.push(idx)
            }
        }
        let style = await svc.createStyle({
            backcolor: svc.currentMapParam()?.darkMode ? 0 : 0xFFFFFF,
            layeron: layerIndexs ? `{"*": "(${layerIndexs.join(",")})"}` : undefined
        }, mid);
        layers.push(style.stylename)
    }

    // 把范围放大点，这样能把级别放小的时候，图也会变小点
    bounds = bounds.scale(2.5);

    // 把最大的图形范围做为地图的范围
    map.updateMapExtent(bounds);


    let wmsurl = svc.wmsTileUrl({
        mapid: mapIds,
        layers: layers,
        version: versions, // 都用最新版本
        mapbounds: bounds.toString() // 全图的范围
    })

    // 有可能多次调用此函数，所以先把数据源和图层先删除了
    sourceId = sourceId ?? 'wms-maps-source';
    layerId = layerId ?? 'wms-maps-layer';
    map.removeSourceEx(sourceId);
    map.addSource(sourceId, {
        'type': 'raster',
        'tiles': [
            wmsurl
        ],
        'tileSize': 256
    });
    map.addLayer({
            'id': layerId,
            'type': 'raster',
            'source': sourceId,
            'paint': { "raster-opacity": 1 }
        }
    );
    if (isSetZoomMin) {
        map.setZoom(0);
    }
    return isBoundsValid;
}


// 根据绘制的json数据，更新地图版本
export const drawJsonUpdateMapVersion = async (map: Map, entsJson: any) => {
    let mapBounds = map.getGeoBounds();
    let addEntitys = [];
    for(let i = 0; i < entsJson.features.length; i++) {
        // 绘制的元素转为cad的元素，demo中只考虑了部分实体类型，可以根据自己的需要扩展
        let feature = entsJson.features[i];
        let addEnt;
        if (feature.geometry.type == "Point") {
            // 点我们用圆来表示，也可以根据属性内容用文字也可以
            addEnt = new vjmap.DbCircle({
                // "#FF0000",去了前面的#，把十六进制转成十进制数字
                color: feature.properties.color ? parseInt(feature.properties.color.substring(1), 16) : 0,
                center: feature.geometry.coordinates,
                radius: mapBounds.width() / 200 // 取地图宽的200分之一做为半径
            })
        } else if (feature.geometry.type == "LineString") {
            addEnt = new vjmap.Db2dPolyline({
                // "#FF0000",去了前面的#，把十六进制转成十进制数字
                color: feature.properties.color ? parseInt(feature.properties.color.substring(1), 16) : 0,
                points: feature.geometry.coordinates
            })
        }  else if (feature.geometry.type == "Polygon") {
            addEnt = new vjmap.DbHatch({
                // "#FF0000",去了前面的#，把十六进制转成十进制数字
                color: feature.properties.color ? parseInt(feature.properties.color.substring(1), 16) : 0,
                points: feature.geometry.coordinates[0],
                pattern: "SOLID",
                alpha: 100 // 设置个透明度
            })
        }
        if (addEnt) {
            addEntitys.push(addEnt);
        }
    }
    let doc = new vjmap.DbDocument();
    /** 来源于哪个图，会在此图的上面进行修改或新增删除，格式如 形式为 mapid/version,如 exam/v1 . */
    let svc = map.getService();
    let param = svc.currentMapParam();

    doc.from = `${param?.mapid}/${param?.version}`; // 当前地图的地图id和版本
    doc.appendEntity(addEntitys); // 把要绘制的实体加上

    
    ElMessage({
        type: 'success',
        message: t('mapCompose.processing'),
    })
    
    let res = await svc.updateMap({
        mapid: param?.mapid || "",
        filedoc: doc.toDoc(),
        mapopenway: param?.mapopenway,
        style: {
            backcolor: param?.darkMode ? 0 : 0xFFFFFF
        }
    })
    if (res.error) {
        showError(res.error);
        return res
    }

    // 切换至新的地图版本
    return await map.switchMap({
        mapid:  res?.mapid || "",
        fileid: res.field,
        version: res.version
    }, true)
}



// 处理生成新的地图
export async function composeCreateMap(map: Map) {
    let res = await dialog({
        is: processMap,
        props: {
            mapBounds: map.getGeoBounds(0.6).toString()
        },
        showBtn: false,
    })
    if (res && res.cancel) return;
    let curMapParam = map.getService().currentMapParam();

    ElMessage({
        type: 'success',
        message: t('mapCompose.processing'),
    })

    let rsp = await map.getService().composeNewMap([
        {
            mapid: curMapParam?.mapid ?? "",
            version: curMapParam?.version,
            fourParameter: res.param // 四参数
        }
    ])
    return rsp;
}