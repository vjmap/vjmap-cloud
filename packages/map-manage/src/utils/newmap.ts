import vjmap from 'vjmap'
import vjcommon from 'vjcommon'
import { showError } from './ui';
import { ElMessageBox } from 'element-plus';
export const createCadMap = async(containerDivId: string, service: vjmap.Service, options: Record<string, any> = {}) => {
    options ??= {}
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
   
    let mapParam = service.currentMapParam();
    let svc = service.clone();
    // 打开地图
    let res = await svc.openMap({
        mapid: options.mapid ?? mapParam?.mapid, // 
        version: options.version ?? mapParam?.version,
        mapopenway: options.mapopenway ?? mapParam?.mapopenway ?? vjmap.MapOpenWay.GeomRender, // 以几何数据渲染方式打开
        style: (options.darkMode ?? mapParam?.darkMode ?? true) ? vjmap.openMapDarkStyle() : vjmap.openMapLightStyle(), // div为深色背景颜色时，这里也传深色背景样式
        // 如果有密码保护的图，要求输入密码回调，如果不传回调函数的话，将用系统的prompt提示输入
        cbInputPassword: (param: {
              mapid: string;
              isPasswordError: boolean;
              tryPasswordCount: number;
              result: any;
        }): Promise<string> => {
          return new Promise((resolve) => {
            if (options.isSlient) {
              resolve('');
            } else if (param.tryPasswordCount > 3) {
                  resolve('');// 如果密码重试次数超过三次
            } else {
                  ElMessageBox.prompt('请输入密码或AccessKey',  `打开图 ${param.mapid} 需要密码`, {
                      confirmButtonText: '确定',
                      cancelButtonText: '取消',
                      inputType: "password"
                  })
                  .then(({ value }) => {
                      resolve(value) ;
                  })
                  .catch(() => {
                      resolve('') ;
                  })
              }
          })
        }
    })
    if (res.error) {
        showError(res.error)
        return
    }
    // 获取地图的范围
    let mapExtent = vjmap.GeoBounds.fromString(res.bounds);
    // 建立坐标系
    let prj = new vjmap.GeoProjection(mapExtent);

    const mapContainer = document.getElementById(mapDivId);
    if (!mapContainer) return;
    // 新建地图对象
    let map = new vjmap.Map({
        container: mapDivId, // container ID
        style: options.vectorStyle ? svc.vectorStyle() : svc.rasterStyle(), 
        center: prj.toLngLat(mapExtent.center()), // 中心点
        zoom: 2,
        renderWorldCopies: false
    });
    // 地图关联服务对象和坐标系
    map.attach(svc, prj);
    // 使地图全部可见
    map.fitMapBounds();

    return map;
}

export const createWebMap = (containerDivId: string, service: vjmap.Service, tileUrl: string) => {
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
    let svc = service.clone();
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
    let webMapTiles = isGaode ? vjcommon.gaodeProviderTiles(!isRoadway) : vjcommon.tiandituProviderTiles(!isRoadway);
    const tiles = webMapTiles.map(t => vjcommon.getTileShards(t)) || [];
    return {
         tileCrs: isGaode ? "gcj02" : "wgs84",
         tileUrl: tiles?.map(t => t.tileUrl) ?? '',
         tileShards: (tiles.length >= 0) ? tiles[0].tileShards : '',
         tileSize: 256,
         tileRetina: 1,
         tileToken: "",
         tileFlipY: false,
         tileMaxZoom: isGaode ? undefined : 18
     };
}