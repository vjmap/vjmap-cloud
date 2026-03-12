<template>
    <el-form>
        <el-row>
            <el-col :span="18">
            <el-radio-group v-model="form.webmaptype" @change="switchWebMap">
                    <el-radio :value="0">{{ t('webMapLayerFourParamter.noOverlay') }}</el-radio>
                    <el-radio :value="1">{{ t('webMapLayerFourParamter.amapRoad') }}</el-radio>
                    <el-radio :value="2">{{ t('webMapLayerFourParamter.amapSatellite') }}</el-radio>
                    <el-radio :value="3">{{ t('webMapLayerFourParamter.tdtRoad') }}</el-radio>
                    <el-radio :value="4">{{ t('webMapLayerFourParamter.tdtSatellite') }}</el-radio>
                </el-radio-group>
            </el-col>
            <el-col :span="6">
            <el-form-item :label="t('webMapLayerFourParamter.fullZoomLevel')">
                <el-input v-model="form.fullZoomLevel"></el-input>
            </el-form-item>
            </el-col>
        </el-row>
        <el-row>
            <el-col :span="24" >
            {{ t('webMapLayerFourParamter.hint') }}
            </el-col>
        </el-row>
        <el-row style="height:450px" :gutter="10">
            <el-col :span="12" >
                <map-view
                    :class="'container map-container-' + (lightTheme ? 'light' : 'dark')"
                    :serviceUrl="serviceUrl"
                    :accessToken="accessToken"
                    :workspace = "workspace"
                    :openMapParam="openMapParam"
                    :isVectorStyle="isVector"
                    :zoom=0
                    @loaded="mapLoaded"
                >
                </map-view>
            </el-col>
            <el-col :span="12">
                <div id="webmap_container">
                </div>
            </el-col>
        </el-row>
        <el-row style="margin-top: 5px;">
             <el-col :offset="1" :span="1">
                <el-button type="success" @click="addMarkers">{{ t('webMapLayerFourParamter.addPoints') }}</el-button>
            </el-col>
            <el-col :offset="2" :span="1">
                <el-button type="warning" @click="delMarkers">{{ t('webMapLayerFourParamter.delAllPoints') }}</el-button>
            </el-col>
            <el-col :offset="3" :span="1">
                <el-button type="info" @click="outputCoordToConsole">{{ t('webMapLayerFourParamter.outputToConsole') }}</el-button>
            </el-col>
            <el-col :offset="5" :span="4">
                <el-button type="primary" @click="confirm">{{ t('webMapLayerFourParamter.confirm') }}</el-button>
                <el-button  @click="close">{{ t('webMapLayerFourParamter.cancel') }}</el-button>
            </el-col>
            <el-col :offset="0" :span="2">
                <el-checkbox class="check" style="margin-left: 10px;" v-model="form.allowsRotation" :label="t('webMapLayerFourParamter.allowRotation')" />
            </el-col>
            <el-col :offset="0" :span="2">
                <el-button type="info" style="margin-left: 5px;" @click="getRotateAngle">{{ t('webMapLayerFourParamter.getRotateAngle') }}</el-button>
            </el-col>
        </el-row>
    </el-form>
</template>


<script setup lang="ts">
import vjmap, { Map } from 'vjmap';
import MapView from '##/components/MapView/Map.vue'
import { reactive, toRaw, onMounted, onUnmounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { i18n } from '~/i18n'
import { useAppStore } from '~/store/app'
import { createMap, getWebTileUrl } from '~/lib/webmap/newmap';
import { showError } from '~/utils/ui';
import { ElMessage } from 'element-plus';
const app = useAppStore();
const { t } = useI18n();
const props = defineProps({
    dialogify: {
        type: Object,
        required: false,
        default: () => ({
            width: '1150px',
            title: i18n.global.t('webMapLayerFourParamter.title')
        })
    },
    lightTheme: {
        type: Boolean,
        required: false,
        default: false,
    },
    mapopenway: {
        type: String,
        required: false,
        default: "GeomRender",
    },
    isVector: {
        type: Boolean,
        required: false,
        default: false,
    }
})

const emit = defineEmits(['confirm', 'cancel'])
// @ts-ignore
let cfg = app.tempConfig['webFpDlg'] || {};

const form = reactive({
    webmaptype: cfg.webmaptype ?? 1,
    fullZoomLevel: cfg.fullZoomLevel ?? 0,
    allowsRotation: cfg.allowsRotation ?? false,
    fourParamter: null
})


let cadmap: Map; // cad地图对象
let webmap: Map; // 互联网地图对象


const serviceUrl = app.serviceUrl; 
const accessToken = app.accessToken;
const workspace = app.curWorkspace;
const openMapParam = reactive({
  mapid: app.curMapId, // 地图ID,(请确保此ID已存在，可上传新图形新建ID)
  mapopenway: props.mapopenway as any, // 以几何数据渲染方式打开
  version: app.curVersion,
  style: {
    backcolor: props.lightTheme ? 0xffffff : 0
  } 
})

const close = () => {
    emit('cancel', null)
}

const confirm = () => {
   saveCfg();
    // @ts-ignore
    form.fourParamter = getFourParamter();
    // @ts-ignore
    form.cadMarkers = getMapMarkerPoints(cadmap);
    // @ts-ignore
    form.webMarkers = getMapMarkerPoints(webmap);
    console.log(toRaw(form) )
    emit('confirm', toRaw(form) )
}

// 保存配置，下次打开时还会有，要不又得重新输入
const saveCfg = ()=> {
    // 保存参数，下次打开时再用
    cfg.webmaptype = form.webmaptype;
    cfg.fullZoomLevel = form.fullZoomLevel;
    cfg.allowsRotation = form.allowsRotation;
    let cadMarkers = getMapMarkerPoints(cadmap);
    let webMarkers = getMapMarkerPoints(webmap);
    let curMapId = `${app.curMapId}_${app.curVersion}_${form.webmaptype / 2}}`
    cfg[curMapId] = {
        cadMarkers,
        webMarkers
    }
    // @ts-ignore
    app.tempConfig['webFpDlg'] = {...app.tempConfig['webFpDlg'], ...cfg};
}

const mapLoaded = async (map: Map) => {
  cadmap = map;
}
let svc = new vjmap.Service(serviceUrl, accessToken);
// 切换至指定工作区
svc.switchWorkspace(app.curWorkspace);
if (app.accessKey) {
    app.accessKey.split(";").map((key: string)=> svc.addAccessKey(key));
}
// 加载之前的markers
const loadCfgMarkers = ()=> {
    let curMapId = `${app.curMapId}_${app.curVersion}_${form.webmaptype / 2}}`
    let markers = cfg[curMapId];
    if (!markers) return;
    if (markers.cadMarkers) {
        for(let i = 0; i < markers.cadMarkers.length; i++) {
            let color = vjmap.randomColor();
            let marker1 = new vjmap.Marker({
                color: color,
                draggable: true
            });
            marker1.setLngLat(cadmap.toLngLat(markers.cadMarkers[i])).addTo(cadmap);

            let marker2 = new vjmap.Marker({
                color: color,
                draggable: true
            });
            marker2.setLngLat(webmap.toLngLat(markers.webMarkers[i])).addTo(webmap);
        }
        cadmap?.fitMapBounds(vjmap.GeoBounds.fromDataExtent(markers.cadMarkers), {padding: 50, duration: 100}); // 范围缩放
        webmap?.fitMapBounds(vjmap.GeoBounds.fromDataExtent(markers.webMarkers), {padding: 50, duration: 100}); // 范围缩放
    }
} 

onMounted(() => {
    setTimeout(()=> {
     webmap = createMap("webmap_container", svc, svc.webMapUrl(getWebTileUrl(form.webmaptype <= 2, form.webmaptype % 2 == 1) as any));
     loadCfgMarkers();
    }, 1000)
});

onUnmounted(()=> {
    webmap?.remove();// 移除地图
})

const switchWebMap = (val: number) => {
    form.webmaptype = val;
    webmap?.remove();// 先移除地图
    delMarkers();
    if (val == 0) return;
    webmap = createMap("webmap_container", svc, svc.webMapUrl(getWebTileUrl(val <= 2, val % 2 == 1) as any));
   
}

// 增加对应点
const addMarkers = ()=> {
    // 先判断之前加的点是否拖动移动过
    let markers = cadmap.getMarkers();
    if (markers.length > 0) {
        let lnglat = markers[markers.length - 1].getLngLat();
        let center = cadmap.getCenter(); 
        if (vjmap.isZero(lnglat.lng - center.lng) && vjmap.isZero(lnglat.lat - center.lat)) {
            // 如果还在中心点，则提示先拖动后，再加了
            ElMessage({
                message: t('webMapFourParamMsg.dragFirst'),
                type: 'error',
            })
            return
        }
    }
    let color = vjmap.randomColor();
    // 增加至cad地图中
    addMarker(cadmap, color);
    // 增加至互联网地图中
    addMarker(webmap, color);

    ElMessage({
        message: t('webMapFourParamMsg.addSuccess'),
        type: 'success',
    })
}

const addMarker = (map: Map, color: string) => {
    let marker = new vjmap.Marker({
        color: color,
        draggable: true
    });
    marker.setLngLat(map.getCenter()).addTo(map);
}

const delMarkers = () => {
    delMapMarkers(cadmap);
    delMapMarkers(webmap);
}

const delMapMarkers = (map: Map) => {
    let markers = map.getMarkers();
    for(let i = markers.length - 1; i >= 0; i--) {
        markers[i].remove();
    }
}

const getMapMarkerPoints = (map: Map) => {
    let markers = map.getMarkers();
    return markers.map(m => {
        return vjmap.geoPoint(map.fromLngLat(m.getLngLat()));
    })
}
// 根据对应点，获取四参数
const getFourParamter = ()=> {
    if (form.webmaptype == 0) return;
    let cadMarkers = getMapMarkerPoints(cadmap);
    let webMarkers = getMapMarkerPoints(webmap);

    if (cadMarkers.length < 2) {
        showError(t('webMapFourParamMsg.fourParamPoints'))
        return;
    }
    // 通过坐标参数求出四参数
    // 把wgs84经纬度坐成墨卡托，这样一定程序上消除一些误差
    webMarkers = webMarkers.map(w => vjmap.geoPoint(vjmap.Projection.lngLat2Mercator(w)));
    let fourparam = vjmap.coordTransfromGetFourParamter(cadMarkers, webMarkers, !form.allowsRotation);
    return [fourparam.dx, fourparam.dy, fourparam.scale, fourparam.rotate]
}

// 旋转四参数旋转角度
// 如果需要旋转才能叠加上。步骤为:
// (1) 先标定公共点，点击“获取四参数旋转角度”,得到旋转角度
// (2) 在更多功能菜单下面，点击“在线图形处理”，输入旋转角度，保存或更新图形
// (3) 重新在四参数叠加管理里面，基于新的图上，选择公共点。即可。
const getRotateAngle = ()=> {
    if (form.webmaptype == 0) return;
    let cadMarkers = getMapMarkerPoints(cadmap);
    let webMarkers = getMapMarkerPoints(webmap);

    if (cadMarkers.length < 2) {
        showError(t('webMapFourParamMsg.fourParamPoints'))
        return;
    }
    // 通过坐标参数求出四参数
    // 把wgs84经纬度坐成墨卡托，这样一定程序上消除一些误差
    webMarkers = webMarkers.map(w => vjmap.geoPoint(vjmap.Projection.lngLat2Mercator(w)));
    let fourparam = vjmap.coordTransfromGetFourParamter(cadMarkers, webMarkers, false); // 这里考虑旋转，需要获取旋转角度
    console.log("四参数旋转角度为:" + fourparam.rotate * 180 / Math.PI);
    ElMessage({
        message: t('webMapFourParamMsg.rotateAngle', { angle: (fourparam.rotate * 180 / Math.PI).toFixed(4) }),
        type: 'success',
    })
}


const outputCoordToConsole = ()=> {
    let cadMarkers = getMapMarkerPoints(cadmap);
    let webMarkers = getMapMarkerPoints(webmap);

    console.log("--- cad Points ---");
    for(let c of cadMarkers) {
        console.log(c.x, c.y)
    }
    console.log("--- web Points ---");
    for(let w of webMarkers) {
        console.log(w.x, w.y)
    }
    if (cadMarkers.length < 2) {
        return;
    }
    // 通过坐标参数求出四参数
    // 把wgs84经纬度坐成墨卡托，这样一定程序上消除一些误差
    webMarkers = webMarkers.map(w => vjmap.geoPoint(vjmap.Projection.lngLat2Mercator(w)));
    let fourparam = vjmap.coordTransfromGetFourParamter(cadMarkers, webMarkers, !form.allowsRotation);
    console.log("--- four paramter: dx, dy, scale, rotate ---");
    console.log(fourparam.dx, fourparam.dy, fourparam.scale, fourparam.rotate)
    ElMessage({
        message: t('webMapFourParamMsg.viewInConsole'),
        type: 'success',
    })
}
</script>

<style scoped lang="scss">
.container {
  position: relative;
  width: 100%;
  height: 100%;
}
.map-container-dark {
     background: #022B4F;
}

.map-container-light {
    background-image: "linear-gradient(rgba(255, 255, 255, 1), rgba(233,255,255, 1), rgba(233,255,255, 1))";
}

#webmap_container {
  position: relative;
  width: 100%;
  height: 100%;
}
</style>