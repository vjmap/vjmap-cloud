<template>
<div class="wrapper">
  <map-view
    v-if="mapId"
    :class="'container map-container-' + (lightTheme ? 'light' : 'dark')"
    :serviceUrl="serviceUrl"
    :accessToken="accessToken"
    :workspace = "workspace"
    :openMapParam="openMapParam"
    :isVectorStyle="isVector"
    :zoom="zoom"
    :bearing="bearing"
    :pitch="pitch"
    :center="center"
    @loaded="mapLoaded"
  >
    <vj-navigation-control :position="'top-left'" v-if="app.showNavigationControl"/>
  </map-view>
  <ui-view v-if="isMapLoaded"></ui-view>
  <do-map-action v-if="isMapDoActioning"></do-map-action>
</div>
</template>
<script setup lang="ts">
import MapView from '##/components/MapView/Map.vue'
import UiView from './UiView.vue';
import { onBeforeMount, ref, reactive, onUnmounted, provide, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useAppStore } from '~/store/app'
import vjmap, { Map, IControl } from 'vjmap';
import VjNavigationControl from '##/components/Controls/Navigation/index.vue'
import { MapExportControl } from '##/shared/mapExport'
import { emitter } from '~/utils/ui';
import DoMapAction from './MapUI/DoMapAction.vue';
import { useMapAction } from '~/lib/mapAction';
import { addMapContextMenu } from '~/utils/map';
import { ElMessageBox } from 'element-plus';
import { useI18n } from 'vue-i18n';
import vjcommon from 'vjcommon';

const { t } = useI18n();
const app = useAppStore();
const route = useRoute();
let vmap: Map; // 地图对象
const isMapLoaded = ref(false);
const { isMapDoActioning } = useMapAction(['mapui', 'el-overlay', 'vjmapgis-control-container'], ['labelCanvas']) // ui和对话框、控件层 labelCanvas为three图层,防止不能响应键盘事件
 let mapId = ref("");
let mapopenway = vjmap.MapOpenWay.GeomRender; // 地图默认打开方式
let isVector = ref(false); // 矢量瓦片打开
let lightTheme = ref(false); // 浅色主题
let isFitMap = ref(false); // 进入时是否全图显示
let workspace = ref("");
let center = ref([0, 0] as [number, number]);
let zoom = ref(0);
let bearing = ref(0);
let pitch = ref(0);
let layer = ref("");
const serviceUrl = app.serviceUrl; 
const accessToken = app.accessToken;
workspace.value = app.curWorkspace;
const openMapParam = reactive({
  mapid: app.curMapId, // 地图ID,(请确保此ID已存在，可上传新图形新建ID)
  mapopenway: mapopenway, // 以几何数据渲染方式打开
  version: '',
  accessKey: app.accessKey,
  style: {
    backcolor: lightTheme.value ? 0xffffff : 0
  },
  // 如果有密码保护的图，要求输入密码回调，如果不传回调函数的话，将用系统的prompt提示输入
  cbInputPassword: (param: {
        mapid: string;
        isPasswordError: boolean;
        tryPasswordCount: number;
        result: any;
  }): Promise<string> => {
     return new Promise((resolve) => {
        if (param.tryPasswordCount > 3) {
            resolve('');// 如果密码重试次数超过三次
        } else {
            ElMessageBox.prompt(t('ui.inputPwdPlaceholder'), `${t('ui.openMapNeedPwd', { mapid: param.mapid })}`, {
                confirmButtonText: t('ui.confirmBtn'),
                cancelButtonText: t('ui.cancelBtn'),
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


provide('map', ()=> vmap); // 注入地图对象

onBeforeMount(() => {
     mapId.value = route.params.mapid as string;
     if (route.query?.version) {
       openMapParam.version = route.query.version as string;
     }
     app.setCurMapIdVer(mapId.value, openMapParam.version);
     openMapParam.mapid = app.curMapId;
     if (route.query?.workspace && route.query?.workspace != app.curWorkspace) {
       // 如果传了工作区名称，并且与之前的不一样
       app.curWorkspace = route.query.workspace as string;
       workspace.value = app.curWorkspace;
     }
     if (route.query?.mapopenway) openMapParam.mapopenway = route.query.mapopenway as any;
     if (route.query?.vector) isVector.value = route.query.vector == 'true';
     if (route.query?.isFitMap) isFitMap.value = route.query.isFitMap == 'true';
     if (route.query?.theme) {
       lightTheme.value = route.query.theme as string == 'light';
     } else {
       lightTheme.value = app.lightTheme;
     }
     openMapParam.style = {  backcolor: lightTheme.value ? 0xFFFFFF : 0}
     openMapParam.accessKey = app.accessKey;
     
     // @ts-ignore
     if (route.query?.lat && route.query?.lng) {
       // @ts-ignore
       center.value = [Number(route.query.lng), Number(route.query.lat)] as [number, number];
     }
     if (route.query?.zoom) {
       zoom.value = Number(route.query.zoom);
     }
     if (route.query?.bearing) {
       bearing.value = Number(route.query.bearing);
     }
     if (route.query?.pitch) {
       pitch.value = Number(route.query.pitch);
     }
     if (route.query?.layer) {
       layer.value = route.query.layer as string;
     }
});

onUnmounted(() => {
  app.setCurMapIdVer('');
})

const mapLoaded = async (map: Map) => {
  vmap = map;
  isMapLoaded.value = true;
  mapInit(map);
}

const mapInit = (map: Map) => {
  if (app.showMousePositionControl) {
    let mousePositionControl = new vjmap.MousePositionControl({ showZoom: true, showBearing: true, showUcs: map.hasUcs()});
     map.addControl(mousePositionControl, "bottom-right");
  }
 
  if (app.showMapExportControl) {
    let mapExportControl = new MapExportControl();
    // @ts-ignore
    map.addControl(mapExportControl, "bottom-right");
  }

  if (app.showMiniMapControl) {
    map.addControl(new vjmap.MiniMapControl({
        containerStyle: {
            background: "#31346a85",
            transform: "scale(0.5)",
            transformOrigin: "15% 100%"
            // 'bottom-left'
            //transformOrigin: "0% 100%"
            //'top-right'
            //transformOrigin: "100% 0%"
            //'top-left'
            //transformOrigin: "0% 0%"
            //'bottom-right'
            //transformOrigin: "100% 100%"
            //'bottom-left'
            //transformOrigin: "0% 100%"
        }
    }), 'bottom-left');
  }

  if (app.showMapContextMenu) {
    addMapContextMenu(map)
  }

  if (isFitMap.value) {
    map.fitMapBounds();
  }

  if (center.value[0] && center.value[1]) {
    map.setCenter([center.value[0], center.value[1]]);
  }
  if (zoom.value) {
    map.setZoom(zoom.value);
  }
  if (bearing.value) {
    map.setBearing(bearing.value);
  }   
  if (pitch.value) {
    map.setPitch(pitch.value);
  }
  if (layer.value) {
    // @ts-ignore
    vjcommon.switchCadLayers(map, [{
      name: layer.value,
      isOff: false
    }], isVector.value);
  }
}

// 主题改变
const themeChange = (isLight: boolean) => {
  lightTheme.value = isLight
};
emitter.on("themeChange", themeChange); 
onUnmounted(() => emitter.off("themeChange", themeChange));

onMounted(async () => {
    await app.getServerConfig();
});
</script>

<style scoped lang="scss">
.wrapper {
  position: relative;
  height: 100%;
}
.container {
  position: absolute;
  width: 100%;
  height: 100%;
}
.map-container-dark {
     background: #022B4F;
}

.map-container-light {
    background-image: "linear-gradient(rgba(255, 255, 255, 1), rgba(233,255,255, 1), rgba(233,255,255, 1))";
}
</style>