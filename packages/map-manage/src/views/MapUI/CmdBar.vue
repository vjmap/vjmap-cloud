<template>
    <el-button-group class="btn-bar">
        <el-tooltip effect="dark" :content="t('cmdBar.fitAll')" placement="top">
            <el-button plain :icon="FullScreen" @click="map.fitMapBounds()"></el-button>
        </el-tooltip>
        <el-tooltip effect="dark" placement="bottom">
            <template #content>
                <el-image style="width: 200px; height: 200px" :src="getQrcodeUrl()" />
                <br />
                <span style="color:greenyellow;font-size: 16px;">{{ t('cmdBar.scanQrcode') }}</span>
            </template>
            <el-button @click="copyUrl">
                <SvgIcon name="qrcode" :width="16" :height="16" color="#0000ff"></SvgIcon>
            </el-button>
        </el-tooltip>
        <el-tooltip effect="dark" placement="bottom" :content="t('cmdBar.propertyTip')">
            <el-button @click="activeTabs('Property')">
                <SvgIcon name="property" :width="16" :height="16" color="#0000ff"></SvgIcon>{{ t('cmdBar.property') }}
            </el-button>
        </el-tooltip>
        <el-tooltip effect="dark" placement="bottom" :content="t('cmdBar.viewportTip')">
            <el-button @click="activeTabs('ViewPort')">
                <SvgIcon name="viewport" :width="16" :height="16" color="#0000ff"></SvgIcon>{{ t('cmdBar.viewport') }}
            </el-button>
        </el-tooltip>
        <el-tooltip effect="dark" placement="bottom" :content="t('cmdBar.drawingTip')">
            <el-button @click="drawTool.showHideDrawTool()">
                <SvgIcon name="drawing" :width="16" :height="16" color="#0000ff"></SvgIcon>{{ t('cmdBar.drawing') }}
            </el-button>
        </el-tooltip>
        <el-tooltip effect="dark" placement="bottom" :content="t('cmdBar.editTip')">
            <el-button @click="gotoDrawVisual">
                <SvgIcon name="draw" :width="16" :height="16" color="#0000ff"></SvgIcon>{{ t('cmdBar.edit') }}
            </el-button>
        </el-tooltip>
        <el-tooltip effect="dark" placement="bottom" :content="t('cmdBar.aiDrawTip')">
            <el-button onclick="window.open('./app/aidraw.html','_blank')">
                <SvgIcon name="draw" :width="24" :height="24" color="#0000ff"></SvgIcon>
            </el-button>
        </el-tooltip>
        <el-tooltip effect="dark" placement="bottom" :content="t('cmdBar.annotationTip')">
            <el-button @click="activeTabs('Annotation')">
                <SvgIcon name="annotation" :width="16" :height="16" color="#0000ff"></SvgIcon>{{ t('cmdBar.annotation') }}
            </el-button>
        </el-tooltip>
        <el-tooltip effect="dark" placement="bottom" :content="t('cmdBar.aiQueryTip')">
            <el-button @click="gotoQueryVisual">
                <SvgIcon name="query" :width="18" :height="22" color="#0000ff"></SvgIcon>{{ t('cmdBar.aiQuery') }}
            </el-button>
        </el-tooltip>
        <el-tooltip effect="dark" placement="bottom" :content="t('cmdBar.dataDisplayTip')">
            <el-button @click="showDataDisplayDlg(map)">
                <SvgIcon name="datadisplay" :width="16" :height="16" color="#0000ff"></SvgIcon>{{ t('cmdBar.dataDisplay') }}
            </el-button>
        </el-tooltip>
        <el-tooltip effect="dark" placement="bottom" :content="t('cmdBar.visualTip')">
            <el-button @click="gotoMapVisual">
                <SvgIcon name="visual" :width="16" :height="16" color="#0000ff"></SvgIcon>{{ t('cmdBar.visual') }}
            </el-button>
        </el-tooltip>
    </el-button-group>
    <el-button-group class="btn-bar2">
        
        <el-dropdown @command="(cmd: string) => runLayerCmd(map, cmd)">
            <el-button>
                <SvgIcon name="layer-group" :width="16" :height="16" color="#0000ff"></SvgIcon>{{ t('cmdBar.layer') }}
            </el-button>
            <template #dropdown>
                <el-dropdown-menu>
                    <el-dropdown-item command="layerPanel">{{ t('cmdBar.layerPanel') }}</el-dropdown-item>
                    <el-dropdown-item command="keepLayer">{{ t('cmdBar.keepLayer') }}</el-dropdown-item>
                    <el-dropdown-item command="closeLayer">{{ t('cmdBar.closeLayer') }}</el-dropdown-item>
                    <el-dropdown-item command="showAllLayer">{{ t('cmdBar.showAllLayer') }}</el-dropdown-item>
                    <el-dropdown-item command="saveLayer">{{ t('cmdBar.saveLayer') }}</el-dropdown-item>
                    <el-dropdown-item command="addLayer">{{ t('cmdBar.addLayer') }}</el-dropdown-item>
                    <el-dropdown-item command="loadLayer">{{ t('cmdBar.loadLayer') }}</el-dropdown-item>
                    <el-dropdown-item command="outputLayer">{{ t('cmdBar.outputLayer') }}</el-dropdown-item>
                </el-dropdown-menu>
            </template>
        </el-dropdown>
        <el-dropdown @command="(cmd: string) => runOtherCmd(cmd)">
            <el-button>
                <SvgIcon name="dection" :width="16" :height="16" color="#0000ff"></SvgIcon>{{ t('cmdBar.aiDetect') }}
            </el-button>
            <template #dropdown>
                <el-dropdown-menu>
                    <el-dropdown-item command="objectDetection">{{ t('cmdBar.objectDetection') }}</el-dropdown-item>
                    <el-dropdown-item command="autoExtractTable">{{ t('cmdBar.autoExtractTable') }}</el-dropdown-item>
                    <el-dropdown-item command="rectExtractTable">{{ t('cmdBar.rectExtractTable') }}</el-dropdown-item>
                    <el-dropdown-item command="extractCenterLines">{{ t('cmdBar.extractCenterLines') }}</el-dropdown-item>
                    <el-dropdown-item command="extractAllBlockRefs">{{ t('cmdBar.extractAllBlockRefs') }}</el-dropdown-item>
                    <el-dropdown-item command="mapCompare">{{ t('cmdBar.mapCompare') }}</el-dropdown-item>
                </el-dropdown-menu>
            </template>
        </el-dropdown>
        <el-dropdown @command="(cmd: string) => runMeasureCmd(map, cmd)">
            <el-button>
                <SvgIcon name="measure" :width="16" :height="16" color="#0000ff"></SvgIcon>{{ t('cmdBar.measure') }}
            </el-button>
            <template #dropdown>
                <el-dropdown-menu>
                    <el-dropdown-item command="measureDist">{{ t('cmdBar.measureDist') }}</el-dropdown-item>
                    <el-dropdown-item command="measureArea">{{ t('cmdBar.measureArea') }}</el-dropdown-item>
                    <el-dropdown-item command="measureAngle">{{ t('cmdBar.measureAngle') }}</el-dropdown-item>
                    <el-dropdown-item command="measureCoordinate">{{ t('cmdBar.measureCoordinate') }}</el-dropdown-item>
                    <el-dropdown-item command="measureCancel">{{ t('cmdBar.measureCancel') }}</el-dropdown-item>
                </el-dropdown-menu>
            </template>
        </el-dropdown>
        <el-dropdown @command="(cmd: string) => runOtherCmd(cmd)">
            <el-button>
                <SvgIcon name="mapoverlay" :width="16" :height="16" color="#0000ff"></SvgIcon>{{ t('cmdBar.overlay') }}
            </el-button>
            <template #dropdown>
                <el-dropdown-item command="clipBoundsToNewMap">{{ t('cmdBar.clipBoundsToNewMap') }}</el-dropdown-item>
                <el-dropdown-item command="processToNewMap">{{ t('cmdBar.processToNewMap') }}</el-dropdown-item>
                <el-dropdown-item command="addWebMapLayerAuto">{{ t('cmdBar.addWebMapLayerAuto') }}</el-dropdown-item>
                <el-dropdown-item command="addWebMapLayerFourParamter">{{ t('cmdBar.addWebMapLayerFourParamter') }}</el-dropdown-item>
                <el-dropdown-item command="gotoMapOverlay">{{ t('cmdBar.gotoMapOverlay') }}</el-dropdown-item>
            </template>
        </el-dropdown>
        <el-dropdown @command="(cmd: string) => runOtherCmd(cmd)">
            <el-button>
                <SvgIcon name="other" :width="16" :height="16" color="#0000ff"></SvgIcon>{{ t('cmdBar.more') }}
            </el-button>
            <template #dropdown>
                <el-dropdown-menu>
                    <el-dropdown-item command="updateStyleBlue">{{ t('cmdBar.styleBlue') }}</el-dropdown-item>
                    <el-dropdown-item command="updateStyleDefault">{{ t('cmdBar.styleDefault') }}</el-dropdown-item>
                    <el-dropdown-item command="showLineWidth">{{ t('cmdBar.showLineWidth') }}</el-dropdown-item>
                    <el-dropdown-item command="hideLineWidth">{{ t('cmdBar.hideLineWidth') }}</el-dropdown-item>
                    <el-dropdown-item command="mapLayout">{{ t('cmdBar.mapLayout') }}</el-dropdown-item>
                    <el-dropdown-item command="mapSlice">{{ t('cmdBar.mapSlice') }}</el-dropdown-item>
                    <el-dropdown-item command="mapMathchObject">{{ t('cmdBar.mapMatchObject') }}</el-dropdown-item>
                    <el-dropdown-item command="map3dlayer">{{ t('cmdBar.map3dLayer') }}</el-dropdown-item>
                    <el-dropdown-item command="map3dengine">{{ t('cmdBar.map3dEngine') }}</el-dropdown-item>
                </el-dropdown-menu>
            </template>
        </el-dropdown>
    </el-button-group>
    <el-autocomplete :placeholder="t('cmdBar.searchPlaceholder')" :suffix-icon="Search" v-model="searchText"
        :fetch-suggestions="querySearchAsync" clearable @select="handleSearchText" style="width:150px" />
    <el-switch v-model="app.lightTheme" inline-prompt active-color="#000080" inactive-color="#0EFFFF" :active-text="t('cmdBar.themeDark')"
        :inactive-text="t('cmdBar.themeLight')" class="themeswitch" @change="themeChange" />
    <div style="z-index: 2; position: absolute; top: 50px; left: 50px;">
        <div class="button-wrapper" v-if="menuItems.length > 0">
            <el-dropdown trigger="hover">
                <el-button class="cyber-button" circle type="primary" size="large">
                    <el-icon>
                        <Menu />
                    </el-icon>
                </el-button>

                <template #dropdown>
                    <el-dropdown-menu>
                        <el-dropdown-item v-for="item in menuItems" :key="item.title" @click="item.onClick">
                            <span>{{ item.title }}</span>
                        </el-dropdown-item>
                    </el-dropdown-menu>
                </template>
            </el-dropdown>
            <div class="pulse-ring"></div>
        </div>
    </div>

    <!-- 添加 AI对话 按钮 -->
    <el-tooltip effect="dark" placement="bottom" :content="t('cmdBar.aiChatTip')">
        <AiChatButton v-if="aiChatButton" @click="onAiChatClick()" />
    </el-tooltip>
</template>

<script setup lang="ts">
import {
    FullScreen,
    Search,
    Menu
} from '@element-plus/icons-vue'
import { ref, inject, onUnmounted } from 'vue';
import vjmap, { Map, Draw, Control, GeoPoint, LngLat, GeoPointLike } from 'vjmap'
import { useAppStore } from '~/store/app'
import { emitter, showError } from '~/utils/ui';
import { useDrawTool } from '~/lib/drawtool';
import { showDataDisplayDlg } from '~/lib/dataDisplay'
import { useSearchText } from '~/lib/search'
import { ElMessage, ElMessageBox } from 'element-plus';
import { dialog } from '~/lib/dialog';
import webMapLayerAuto from '~/views/Dialog/webMapLayerAuto.vue'
import webMapLayerFourParamter from '~/views/Dialog/webMapLayerFourParamter.vue'
import { addTiandituMap, addGaodeMap, removeWebMapLayer } from '~/lib/webmap/weblayer';
import { clipBoundsCreateMap, composeCreateMap } from '~/lib/mapCompose';
import { runMeasureCmd } from '~/lib/mapMeasure';
import router from '~/router';
import { useLocalePath } from '~/composables/useLocalePath';
import { useI18n } from 'vue-i18n';
import mapSliceSetting from '../Dialog/mapSliceSetting.vue';
import mapLayouts from '../Dialog/mapLayouts.vue';
import objectMatch from '../Dialog/objectMatch.vue';
import { extractMapTable } from '~/lib/mapExtractTable';
import AiChatButton from '~/components/AiChatButton.vue';
import vjcommon from 'vjcommon'
import ExtractCenterLinesSetting from '~/views/Dialog/ExtractCenterLinesSetting.vue'
import mapBlockRefs from '~/views/Dialog/mapBlockRefs.vue'
import mapCompare from '~/views/Dialog/mapCompare.vue'
import SelectLngLat from '../Dialog/SelectLngLat.vue';
import { showVueCompControl } from '~/lib/vueCompControl';
import objectDectionSetting from '~/views/Dialog/objectDectionSetting.vue'
const { t, locale } = useI18n();
const app = useAppStore();
const { localePath } = useLocalePath();
const map = (inject('map') as Function)() as Map;
const drawTool = useDrawTool(map);
const { searchText, querySearchAsync, handleSearchText } = useSearchText(map);
interface MenuItem {
    title: string;
    onClick: Function;
}

const menuItems = ref<MenuItem[]>([]);

const aiChatButton = ref(app.showAiChatButton);
let aiChat: any;
const onAiChatClick = async () => {
    aiChatButton.value = false;

    let context = {
        ui: {
            addMenuItem: (title: string, onClick: Function) => {
                menuItems.value.push({
                    title: title,
                    onClick: onClick
                });
            },
            removeMenuItem: (title: string) => {
                menuItems.value = menuItems.value.filter(item => item.title !== title);
            },
            deleteMenuItems: () => {
                menuItems.value = [];
            }
        }
    }
    // 加载vjchat库
    // @ts-ignore
    if (typeof vjchat !== "object") {
        let svc = map.getService();
        const _url = svc.baseUrl() + "version";
        // @ts-ignore
        let res = await svc._get(_url, {});
        let version = '';
        if (res && "data" in res) {
            let data = res["data"];
            version = data.version
        }
        // 版本变化了，需不用缓存重新下载下
        // vjchat.umd.js 中没有打包 vjmap, 需要把vjmap做为全局对象
        window.vjmap = vjmap;
        // 如果没有环境
        await vjmap.addScript([{
            src: "./lib/vjchat.umd.js" + `?ver=${version}`
        }])
    }
    // @ts-ignore
    aiChat = vjchat.attachMap(map, vjmap, {
        title: `${t('common.productName')} ${t('mapCard.aiChatTooltip')}`,
        chat: {
            showAiDrawButton: true,
        },
        context: context, // 替换默认的上下文函数
        theme: {
            mode: "dark"
        },
        silent: false,
        hiddenUI: false,
        resizable: true,
        minimizePosition: "right",
        position: { right: 10, top: 100 },
        size: { width: 420, height: 500 },
        buttonControl: {
            position: "top-left",
            left: -40,
            top: 5
        },
        opacity: 0.8, // 设置透明度
        onClose: () => {
            aiChatButton.value = true;
        }
    })
}

onUnmounted(() => {
    // @ts-ignore
    if (!aiChatButton.value && aiChat) {
        // 页面退出时，销毁ai对话框
        // @ts-ignore
        aiChat.destroy();
    }
})

const themeChange = async () => {
    await map.updateStyle(map.getService(), {
        backcolor: app.lightTheme ? 0xFFFFFF : 0//深色为黑色，浅色为白色
    });
    emitter.emit("themeChange", app.lightTheme); // 主题改变
}

const activeTabs = (tabname: string, param?: object) => {
    emitter.emit("activeSideBarTabs", {
        name: tabname,
        ...param
    });
}

const copyUrl = () => {
    let url = getQrcodeUrl(true, true);
    navigator.clipboard.writeText(url).then(() => {
        ElMessage.success(t('cmdBar.urlCopied'));
    });
}

const runOtherCmd = (cmd: string) => {
    if (cmd == 'updateStyleBlue') {
        map.updateStyle(map.getService(), {
            name: "styleBlue",
            expression: "var color := gFilterCustomTheme(gInColorRed, gInColorGreen, gInColorBlue, 200, 200, 0.1);gOutColorRed[0] := gRed(color);gOutColorGreen[0] := gGreen(color);gOutColorBlue[0] := gBlue(color);"
        })
    } else if (cmd == 'updateStyleGray') {
        map.updateStyle(map.getService(), {
            name: "styleGray",
            expression: "var color := gFilterMaxAvg(gInColorRed, gInColorGreen, gInColorBlue);gOutColorRed[0] := gRed(color);gOutColorGreen[0] := gGreen(color);gOutColorBlue[0] := gBlue(color);"
        })
    } else if (cmd == 'updateStyleDefault') {
        map.updateStyle(map.getService(), {
            name: "styleDefault",
            backcolor: map.getService().currentMapParam()?.darkMode ? 0 : 0xFFFFFF,
            expression: ""
        })
    } else if (cmd == 'showLineWidth') {
        map.updateStyle(map.getService(), {
            name: "styleShowLineWidth",
            backcolor: map.getService().currentMapParam()?.darkMode ? 0 : 0xFFFFFF,
            lineweight: [1] // 所有设置都设置为显示线宽，如果低级别要关闭线宽，高线别要显示线宽，可以设置为[0,0,0,0,1] 表示到5级才显示线宽
        })
    } else if (cmd == 'hideLineWidth') {
        map.updateStyle(map.getService(), {
            name: "styleHideLineWidth",
            backcolor: map.getService().currentMapParam()?.darkMode ? 0 : 0xFFFFFF,
            lineweight: [0] // 所有设置都设置为不显示线宽，如果低级别要关闭线宽，高线别要显示线宽，可以设置为[0,0,0,0,1] 表示到5级才显示线宽
        })
    } else if (cmd == 'addWebMapLayerAuto') {
        addWebMapLayerAuto();
    } else if (cmd == 'addWebMapLayerFourParamter') {
        addWebMapLayerFourParamter();
    } else if (cmd == 'gotoMapOverlay') {
        gotoMapOverlay();
    } else if (cmd == 'objectDetection') {
        objectDetection();
    } else if (cmd == 'autoExtractTable') {
        extractTable(true);
    } else if (cmd == 'rectExtractTable') {
        extractTable(false);
    } else if (cmd == 'extractCenterLines') {
        extractCenterLines();
    } else if (cmd == 'extractAllBlockRefs') {
        showVueCompControl(map, mapBlockRefs, "mapBlockRefs");
    } else if (cmd == 'mapCompare') {
        showMapCompare();
    } else if (cmd == 'clipBoundsToNewMap') {
        clipBoundsToNewMap();
    } else if (cmd == 'processToNewMap') {
        processToNewMap();
    } else if (cmd == 'mapSlice') {
        mapSlice();
    } else if (cmd == 'mapLayout') {
        mapLayout();
    } else if (cmd == "mapMathchObject") {
        mapMathchObject();
    } else if (cmd == "map3dlayer") {
        mapView3d(true);
    } else if (cmd == "map3dengine") {
        mapView3d(false);
    }
}

// 3d查看
const mapView3d = (isMap2d: boolean) => {
    let svc = map.getService();
    let mapParam = svc.currentMapParam();
    let param: Record<string, any> = {};
    param["map2d"] = isMap2d;
    param["mapid"] = mapParam?.mapid;
    param["version"] = mapParam?.version;
    //  if (app.curWorkspace) {
    //     param['workspace'] = app.curWorkspace;
    // }
    param["mapopenway"] = mapParam?.mapopenway ?? vjmap.MapOpenWay.GeomRender;
    // if (mapParam?.mapopenway == vjmap.MapOpenWay.GeomRender && window.location.href.indexOf("vector=true") > 0) {
    //     param["vector"] = true;
    // }
    param["darkTheme"] = !app.lightTheme;
    if (!app.lightTheme) {
        param["background"] = "022B4F"
    }
    param["gridHelper"] = true;
    let urlParam = Object.keys(param).map(item => item + "=" + param[item]).join("&");

    let href = "https://vjmap.com/effect/design3d/";
    if (locale.value === 'en') {
        urlParam += "&lang=en";
    }
    href += "?" + urlParam;
    window.open(href, '_blank')
}
// 图形缓存切片
const mapSlice = async () => {
    let svc = map.getService();
    let param = svc.currentMapParam();
    let res = await dialog({
        is: mapSliceSetting,
        showBtn: false,
        props: {
            mapid: param?.mapid,
            version: param?.version,
            layer: param?.layer,
            ismvt: map.hasVectorLayer() ? 1 : 0
        }
    })
    if (res && res.cancel) return;

    try {
        let result = await svc.cmdSliceLayer({
            /** 地图ID(为空时采用当前打开的mapid). */
            mapid: res.mapid,
            /** 地图版本(为空时采用当前打开的地图版本). */
            version: res.version,
            /** 图层名称（为空时采用当前打开的地图图层名称).如果为数组时，表示对多个图层进行切片 */
            layer: res.layer,
            /** 级别（切的第几级）, 如果为数组时，layer也必须是数组，一一对应 */
            zoom: res.zoom,
            /** 是否是矢量切片，如果否则为栅格瓦片切片. 如果为数组时，layer也必须是数组，一一对应 */
            ismvt: res.ismvt === 1 ? true : false,
            /** 繁忙时一次批处理等待时间. */
            busyBatchSleepMs: res.busyBatchSleepMs || 10,
            /** 是否取消所有的切片（正在切时有效）. */
            isAllCancel: res.isAllCancel
        })
        ElMessage({
            message: t('cmdBar.sliceSuccess') + JSON.stringify(result),
            type: 'success',
        })
    } catch (error) {
        showError(t('cmdBar.sliceFailed'), error)
    }


}

// 与互联网地图自动叠加
const addWebMapLayerAuto = async () => {
    // 获取中心点，要叠加互联网地图要求是地理坐标X是8位，Y是7位，如果X没有带系的话，X可以是6位
    let center = map.fromLngLat(map.getCenter());
    let strX = parseInt(center.x) + "";
    let xLen = strX.length;
    let yLen = (parseInt(center.y) + "").length;
    if (!(yLen == 7 && (xLen == 6 || xLen == 8))) {
        ElMessage({
            message: t('cmdBar.webMapCoordWarning'),
            type: 'warning',
        })
        return;
    }

    let epsg;
    let selectCrs;
    if (xLen == 6) {
        // 如果x只有6位，则需要选择此地图在哪个省市才能确定
        let res1 = await dialog({
            is: SelectLngLat,
            showBtn: false,
            props: {
                map: map,
                isGaode: true,
                isRoadway: true
            }
        })
        if (res1 && res1.cancel) return;
        let lngLat = res1.lnglat;
        if (lngLat) {
            let res = vjmap.transform.getEpsgCode([lngLat.lng, lngLat.lat]);
            let curDist;
            selectCrs = lngLat.crs;
            let curEpsg;
            // 获取最接近的epsg
            for (let item of res) {
                if (item.crs == vjmap.transform.EpsgCrsTypes.CGCS2000 && res1.crs != 2000) {
                    continue;
                } else if (item.crs == vjmap.transform.EpsgCrsTypes.Beijing54 && res1.crs != 54) {
                    continue;
                } else if (item.crs == vjmap.transform.EpsgCrsTypes.Xian80 && res1.crs != 80) {
                    continue;
                }
                let epsg = item.epsg;
                let result = await map.getService().cmdTransform("EPSG:4326", epsg, vjmap.geoPoint([lngLat.lng, lngLat.lat])); // 如果不想调服务转，也可以在前端用proj4库
                let pt = result[0];// 返回的第1条结果
                let dist = vjmap.geoPoint(pt).distanceTo(vjmap.geoPoint(center))
                if (curDist === undefined) {
                    curDist = dist;
                    curEpsg = epsg;
                } else if (dist < curDist) {
                    curDist = dist;
                    curEpsg = epsg;
                }
            }
            if (curEpsg) epsg = curEpsg.replace("EPSG:", "");
        }
    }
    let res = await dialog({
        is: webMapLayerAuto,
        showBtn: false,
        props: {
            xFirstTwo: epsg ?? (xLen == 8 ? strX.substring(0, 2) : ""),
            crs: selectCrs
        }
    })
    if (res && res.cancel) return;
    const xFirstTwo = res.xFirstTwo;
    if (!xFirstTwo) {
        ElMessage({
            message: t('cmdBar.xCoordRequired'),
            type: 'warning',
        })
        return;
    }
    let crs = vjmap.transform.EpsgCrsTypes.CGCS2000;
    if (res.crs == 54) {
        crs = vjmap.transform.EpsgCrsTypes.Beijing54;
    } else if (res.crs == 80) {
        crs = vjmap.transform.EpsgCrsTypes.Xian80;
    }
    let transform = xLen == 6 && +res.xFirstTwo < 100; // 如果x只有6位，则需要叠加前对cad图进行一个带系平移操作，并且只有两位
    removeWebMapLayer(map); // 先移除所有互联网地图图层

    if (res.webmaptype > 0) {
        // 把cad全图级别设置大点，这样地图缩小的时候，能看更多的互联网地图
        let initZoom = +res.fullZoomLevel;

        let svc = map.getService();
        await map.updateStyle(svc, {
            name: "styleWebMap",
            backcolor: res.webmaptype % 2 == 0 ? 0 : 0xFFFFFF,
            clipbounds: Math.pow(2, initZoom),
            mapid: svc.currentMapParam()?.mapid,
            version: svc.currentMapParam()?.version
        });
        map.setZoom(initZoom);
        map.setCenter(map.toLngLat(center));
    }
    if (res.webmaptype == 1 || res.webmaptype == 2) {
        // 叠加高德
        addGaodeMap(map, crs, +res.xFirstTwo, transform ? `${+res.xFirstTwo * 1000000},0,1,0` : undefined, res.webmaptype == 1);
    } else if (res.webmaptype == 3 || res.webmaptype == 4) {
        // 叠加天地图
        addTiandituMap(map, crs, +res.xFirstTwo, transform ? `${+res.xFirstTwo * 1000000},0,1,0` : undefined, res.webmaptype == 3);
    }
    /* 坐标转换测试代码
    // web点转cad点坐标
    let lngLat: GeoPointLike = [106, 39];
    let webEpsg = "EPSG:4326";
    if (res.webmaptype == 1 || res.webmaptype == 2) {
        // 如果高德，先要转成wgs84
         lngLat = vjmap.transform.convert(
            lngLat, 
            vjmap.transform.CRSTypes.GCJ02, 
            vjmap.transform.CRSTypes.WGS84
        );
    }
    // @ts-ignore
    let cadEpsg = vjmap.transform.getEpsgParam(crs, +res.xFirstTwo).epsg;
    // @ts-ignore
    let cadPoint = await map.getService().cmdTransform(webEpsg, cadEpsg, vjmap.geoPoint(lngLat));
    cadPoint = cadPoint[0];// 取第一个值
    if (transform) {
        // 如果只有六位，把转换完成的x减去前面的两位
        cadPoint[0] -= +res.xFirstTwo * 1000000;
    }*/
}


// 与互联网地图四参数叠加
const addWebMapLayerFourParamter = async () => {
    let center = map.fromLngLat(map.getCenter());
    let res = await dialog({
        is: webMapLayerFourParamter,
        showBtn: false
    })
    if (res && res.cancel) return;

    removeWebMapLayer(map); // 先移除所有互联网地图图层

    if (res.webmaptype > 0) {
        if (!res.fourParamter) {
            return;
        }
        // 把cad全图级别设置大点，这样地图缩小的时候，能看更多的互联网地图
        let initZoom = +res.fullZoomLevel;

        let svc = map.getService();
        await map.updateStyle(svc, {
            name: "styleWebMap",
            backcolor: res.webmaptype % 2 == 0 ? 0 : 0xFFFFFF,
            clipbounds: Math.pow(2, initZoom),
            mapid: svc.currentMapParam()?.mapid,
            version: svc.currentMapParam()?.version
        });
        map.setZoom(initZoom);
        map.setCenter(map.toLngLat(center));
    }
    if (res.webmaptype == 1 || res.webmaptype == 2) {
        // 叠加高德
        addGaodeMap(map, "", +res.xFirstTwo, res.fourParamter, res.webmaptype == 1);
    } else if (res.webmaptype == 3 || res.webmaptype == 4) {
        // 叠加天地图
        addTiandituMap(map, "", +res.xFirstTwo, res.fourParamter, res.webmaptype == 3);
    }
    map.removeMarkers();
    // 增加对应点
    if (res.cadMarkers) {
        res.cadMarkers.forEach((pt: GeoPoint) => {
            new vjmap.Marker({ color: "#f00" }).setLngLat(map.toLngLat(pt)).addTo(map);
        });
    }
    if (res.webMarkers) {
        res.webMarkers.forEach((pt: GeoPoint) => {
            // 先转成墨卡托
            let co3857 = vjmap.transform.convert(
                [pt.x, pt.y],
                vjmap.transform.CRSTypes.EPSG4326,
                vjmap.transform.CRSTypes.EPSG3857
            );
            // 再调用四参数反算求出cad的坐标
            let coCad = vjmap.coordTransfromByInvFourParamter(vjmap.geoPoint(co3857), {
                dx: res.fourParamter[0],
                dy: res.fourParamter[1],
                scale: res.fourParamter[2],
                rotate: res.fourParamter[3]
            })
            new vjmap.Marker({ color: "#0f0" }).setLngLat(map.toLngLat(coCad)).addTo(map);
        });
    }
    if (res.allowsRotation) {
        // 如果允许旋转，则需要把地图旋转一个角度，使互联网地图是正的
        map.setBearing(vjmap.radToDeg(res.fourParamter[3]));
    }
}

// 在地图上选择范围，然后生成新的地图
const clipBoundsToNewMap = async () => {
    let res = await clipBoundsCreateMap(map);
    if (!res.status) {
        showError(res.error);
        return;
    }
    ElMessageBox.confirm(
        t('cmdBar.confirmUpdateOrCreate'),
        t('ui.tipTitle'),
        {
            confirmButtonText: t('common.yes'),
            cancelButtonText: t('common.no'),
            type: 'info',
        }
    )
        .then(() => {
            let mapParam = map.getService().currentMapParam();
            router.push(localePath(`/upload?fileid=${res.fileid}&mapid=${mapParam?.mapid}`));
        })
        .catch(() => {
            router.push(localePath(`/upload?fileid=${res.fileid}`));
        })
}

let currentLayersOn: any[] = [];
let saveLayersOn: any[] = [];
const runLayerCmd = async (map: Map, cmd: string) => {
    if (cmd == "layerPanel") {
        activeTabs('LayerManage')
    } else if (cmd == "keepLayer") {
        // @ts-ignore
        let res = await vjcommon.selectFeatures(map, true, false, false, true);
        // @ts-ignore
        vjcommon.clearHighlight(map);
        if (!res || res.length == 0) return;
        const layeronSet = new Set(res.map((f: any) => f.properties.layerindex))
        let layers = map.getService().getMapLayers();
        let layeron = layers.filter(e => layeronSet.has(e.index)).map(e => ({ name: e.name, isOff: false }))
        // @ts-ignore
        vjcommon.switchCadLayers(map, layeron, map.hasVectorLayer());
        currentLayersOn = layeron;
    } else if (cmd == "closeLayer") {
        // @ts-ignore
        let res = await vjcommon.selectFeatures(map, true, false, false, true);
        // @ts-ignore
        vjcommon.clearHighlight(map);
        if (!res || res.length == 0) return;
        const layeronSet = new Set(res.map((f: any) => f.properties.layerindex))
        let layers = map.getService().getMapLayers();
        let layeron = layers.filter(e => !layeronSet.has(e.index)).map(e => ({ name: e.name, isOff: false }))
        // @ts-ignore
        vjcommon.switchCadLayers(map, layeron, map.hasVectorLayer());
        currentLayersOn = layeron;

    } else if (cmd == "saveLayer") {
        saveLayersOn = currentLayersOn;
    } else if (cmd == "showAllLayer") {
        let layers = map.getService().getMapLayers();
        let layeron = layers.map(e => ({ name: e.name, isOff: false }))
        // @ts-ignore
        vjcommon.switchCadLayers(map, layeron, map.hasVectorLayer());
        currentLayersOn = layeron;
    } else if (cmd == "addLayer") {
        const mergedLayers = Array.from(new Set([...saveLayersOn.map(layer => layer.name), ...currentLayersOn.map(layer => layer.name)]));
        currentLayersOn = mergedLayers.map(name => ({ name, isOff: false }));
        // @ts-ignore
        vjcommon.switchCadLayers(map, currentLayersOn, map.hasVectorLayer());
    } else if (cmd == "loadLayer") {
        // @ts-ignore
        vjcommon.switchCadLayers(map, saveLayersOn, map.hasVectorLayer());
        currentLayersOn = saveLayersOn;
    } else if (cmd == "outputLayer") {
        let showLayerNames = currentLayersOn.map(e => e.name).join(",");
        if (currentLayersOn.length == 0) {
            showLayerNames = map.getService().getMapLayers().filter(e => e.isOff == false).map(e => e.name).join(",");
        }
        ElMessage({
            message: t('cmdBar.layerListMsg', { names: showLayerNames }),
            type: 'success',
        })
        console.log(showLayerNames)
    }
}

// 在现有地图上，根据参数处理新的图形
const processToNewMap = async () => {
    let res = await composeCreateMap(map);
    if (!res.status) {
        showError(res.error);
        return;
    }
    ElMessageBox.confirm(
        t('cmdBar.confirmUpdateOrCreate'),
        t('ui.tipTitle'),
        {
            confirmButtonText: t('common.yes'),
            cancelButtonText: t('common.no'),
            type: 'info',
        }
    )
        .then(() => {
            let mapParam = map.getService().currentMapParam();
            router.push(localePath(`/upload?fileid=${res.fileid}&mapid=${mapParam?.mapid}`));
        })
        .catch(() => {
            router.push(localePath(`/upload?fileid=${res.fileid}`));
        })
}

// 获取当前页面url二维码图片
const getQrcodeUrl = (isPc?: boolean, isGetMapUrl?: boolean) => {
    let svc = map.getService();
    let mapParam = svc.currentMapParam();
    let url = app.serviceUrl.replace("api/v1", "") + "_mapviewer?";
    let param: Record<string, any> = {};
    param["render"] = 1; // 默认几何栅格
    if (mapParam?.mapopenway == vjmap.MapOpenWay.Memory) {
        param["render"] = 0; // 内存直接打开
    } else if (mapParam?.mapopenway == vjmap.MapOpenWay.GeomRender && window.location.href.indexOf("vector=true") > 0) {
        param["render"] = 2; // 默认几何矢量
    }

    param["mapid"] = mapParam?.mapid;
    param["version"] = mapParam?.version;
    param["layer"] = mapParam?.layer;

    param["centerX"] = map.getCenter().lng;
    param["centerY"] = map.getCenter().lat;
    param["zoom"] = map.getZoom();
    param["pitch"] = map.getPitch();
    param["bearing"] = map.getBearing();
    param["light"] = app.lightTheme;

    param["title"] = `${app.productName}vjmap-图名称:${mapParam?.mapid}-版本:${mapParam?.version}-样式:${mapParam?.layer}`;

    param["mobile"] = isPc === true ? false : true;
    param['token'] = app.accessToken;
    if (app.curWorkspace) {
        param['workspace'] = app.curWorkspace;
    }

    url = url + Object.keys(param).map(item => item + "=" + param[item]).join("&");
    console.log(url)
    if (isGetMapUrl === true) {
        return url;
    }
    return svc.qrcodeUrl(url);
}

// 查看图纸布局空间
const mapLayout = async () => {
    let param = map.getService().currentMapParam();
    let layout = param?.layouts ?? [];
    layout = [t('cmdBar.modelSpace'), ...layout]; // 把默认的模型空间也加上
    let res = await dialog({
        is: mapLayouts,
        showBtn: false,
        props: {
            layouts: layout.map(t => { return { layout: t } })
        }
    })
    if (res && res.cancel) return;

    let layoutIndex = res;
    if (layoutIndex < 0) return;
    if (res.isExportLayout) {
        // 如果是导出
        ElMessage({
            type: 'success',
            message: t('cmdBar.exportingMsg'),
        })
        let res = await map.getService().cmdExportLayout({
            mapid: param?.mapid ?? '',
            version: param?.version,
            layoutIndex: layoutIndex
        })
        if (res.error) {
            showError(res.error);
            return
        }
        if (res.fileid) {
            router.push(localePath(`/upload?fileid=${res.fileid}`));
        }
        return;
    }
    // 切换至新的地图版本
    await map.switchMap({
        mapid: param?.mapid || "",
        version: param?.version,
        mapopenway: vjmap.MapOpenWay.Memory,
        layoutIndex: layoutIndex
    }, true)
    map.fitMapBounds();
}

const getVisualHref = () => {
    let href = window.location.origin + window.location.pathname;
    if (href.indexOf("cloud") >= 0) {
        href = href.replace("cloud", "visual");
    } else {
        href = "https://vjmap.com/app/visual/";
    }
    return href;
}
const getMapCurParam = () => {
    let svc = map.getService();
    let mapParam = svc.currentMapParam();
    let param: Record<string, any> = {};
    param["mapid"] = mapParam?.mapid;
    param["version"] = mapParam?.version;
    if (app.curWorkspace) {
        param['workspace'] = app.curWorkspace;
    }
    param["mapopenway"] = mapParam?.mapopenway ?? vjmap.MapOpenWay.GeomRender;

    if (mapParam?.mapopenway == vjmap.MapOpenWay.GeomRender && window.location.href.indexOf("vector=true") > 0) {
        param["vector"] = true;
    }
    param["theme"] = app.lightTheme ? 'light' : 'dark';
    return Object.keys(param).map(item => item + "=" + param[item]).join("&");
}
const gotoDrawVisual = () => {
    let href = getVisualHref() + "#/draw";
    href += "?" + getMapCurParam();
    window.open(href, '_blank')
}

const gotoQueryVisual = () => {
    let href = getVisualHref() + "#/query";
    href += "?" + getMapCurParam();
    window.open(href, '_blank')
}

const gotoMapVisual = () => {
    let href = getVisualHref() + "#/edit";
    href += "?" + getMapCurParam() + `&key=${vjmap.RandomID(8).toLowerCase()}&isLocal=true`;
    window.open(href, '_blank')
}

const gotoMapOverlay = () => {
    let href = getVisualHref() + "#/wms";
    href += "?" + getMapCurParam() + `&key=${vjmap.RandomID(8).toLowerCase()}&isLocal=true`;
    window.open(href, '_blank')
}


const mapMathchObject = async () => {
    // 实体目标检测
    let param = await dialog({
        is: objectMatch,
        props: {
            map: map
        },
        showBtn: false,
    })
    if (!param) return;
    ElMessage({
        type: 'success',
        message: t('cmdBar.findingMatchMsg'),
    })
    let svc = map.getService();
    let antPathAnimateLine: any = map.getCustomKeyValue("matchAntPathAnimateLine");
    if (antPathAnimateLine) {
        antPathAnimateLine.remove();
        antPathAnimateLine = null;
        map.setCustomKeyValue("matchAntPathAnimateLine", null);
    }
    param = {
        ...param,
        mapid: svc.currentMapParam()?.mapid,
        version: svc.currentMapParam()?.version
    }
    const result = await svc.cmdMatchObject(param);
    if (result.error) {
        showError(t('cmdBar.detectFailed'), result.error)
        return
    }
    let match = result.match.split(";");
    let geoDatas = [];
    for (let i = 0; i < match.length; i++) {
        if (match[i].indexOf(",") <= 0) continue;
        const items = match[i].split(",");
        const pts = [[+items[0], +items[1]], [+items[2], +items[3]], [+items[4], +items[5]], [+items[6], +items[7]]];
        pts.push(pts[0])

        geoDatas.push({
            points: map.toLngLat(pts.map(p => vjmap.geoPoint(p))),
            properties: {
                color: "#ff0000"
            }
        })
    }
    antPathAnimateLine = vjmap.createAntPathAnimateLineLayer(map, geoDatas, {
        fillColor1: "#f00",
        fillColor2: "#0ffb",
        canvasWidth: 128,
        canvasHeight: 32,
        frameCount: 4,
        lineWidth: 4,
        lineOpacity: 0.8
    });
    map.setCustomKeyValue("matchAntPathAnimateLine", antPathAnimateLine)
    ElMessage({
        type: 'success',
        message: t('cmdBar.matchCountMsg', { count: geoDatas.length }),
    })
}


// 提取表格
const extractTable = async (isAuto?: boolean) => {
    extractMapTable(map, isAuto);
}

// 提取中心线
const extractCenterLines = async () => {
    showVueCompControl(map, ExtractCenterLinesSetting, "extractCenterLines");
}

// 智能识别
const objectDetection = () => {
    showVueCompControl(map, objectDectionSetting, "objectDection");
}

const showMapCompare = async () => {
    let opts = {
        mapid1: map.getService().currentMapParam()?.mapid,
        version1: map.getService().currentMapParam()?.version
    }
   
    showVueCompControl(map, mapCompare, "mapCompare", opts);
}           
</script>

<style lang="scss" scoped>
:deep(.el-button) {
    padding: 4px 4px;
}

.btn-bar {
    margin: 5px 0px 5px 50px;
    opacity: 0.9;
}

.btn-bar2 {
    margin: 5px 5px 5px 0px;
    opacity: 0.9;

    .el-button {
        border-radius: 0px !important;
    }
}

.themeswitch {
    padding-left: 5px;
}

.cyber-button {
    position: relative;
    z-index: 2;
    width: 48px !important;
    height: 48px !important;
    font-size: 20px;
    background: linear-gradient(145deg, #2a2a72, #009ffd);
    border: none;
    box-shadow: 0 0 15px rgba(0, 159, 253, 0.5);
    transition: all 0.3s ease;
    padding: 0;
    display: flex;
    align-items: center;
    justify-content: center;
}

.cyber-button::after {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(0, 159, 253, 0.2) 0%, transparent 70%);
    opacity: 0;
    transition: opacity 0.3s ease;
}

.cyber-button:hover::after {
    opacity: 1;
}

.el-popper {
    background: rgba(28, 32, 48, 0.85) !important;
    border: 1px solid rgba(0, 159, 253, 0.6) !important;
    backdrop-filter: blur(12px);
    box-shadow: 0 8px 24px rgba(0, 159, 253, 0.15) !important;
}

.el-dropdown-menu {
    background: transparent !important;
    border: none !important;
    padding: 8px 0;
}

.el-dropdown-menu__item {
    color: rgba(255, 255, 255, 0.9) !important;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 12px 20px;
    background: transparent !important;
    font-size: 16px;
    min-width: 120px;
}

.el-dropdown-menu__item:not(.is-disabled):hover {
    background: linear-gradient(90deg,
            rgba(42, 42, 114, 0.6),
            rgba(0, 159, 253, 0.6)) !important;
    color: #fff !important;
    backdrop-filter: blur(4px);
}

.el-dropdown-menu__item .el-icon {
    margin-right: 4px;
    font-size: 18px;
    color: #009ffd;
}

.el-popper__arrow::before {
    background: rgba(28, 32, 48, 0.85) !important;
    border: 1px solid rgba(0, 159, 253, 0.6) !important;
}

.el-popper.is-light {
    background: rgba(28, 32, 48, 0.85) !important;
    border-color: rgba(0, 159, 253, 0.6) !important;
}

.el-popper.el-dropdown__popper {
    background: rgba(28, 32, 48, 0.85) !important;
    border-color: rgba(0, 159, 253, 0.6) !important;
}

.button-wrapper {
    position: relative;
    width: 48px;
    height: 48px;
}

.pulse-ring {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 100%;
    height: 100%;
    border-radius: 50%;
    border: 2px solid rgba(0, 159, 253, 0.3);
    animation: pulse 2s cubic-bezier(0.455, 0.03, 0.515, 0.955) infinite;
}

@keyframes pulse {
    0% {
        width: 100%;
        height: 100%;
        opacity: 0.8;
    }

    100% {
        width: 150%;
        height: 150%;
        opacity: 0;
    }
}

.ai-button-container {
    position: fixed;
    bottom: 40px;
    right: 260px;
    z-index: 1000;
}

.ai-button-wrapper {
    position: relative;
    width: 56px;
    height: 56px;
}

.ai-button {
    position: relative;
    width: 56px !important;
    height: 56px !important;
    background: linear-gradient(135deg, #00c6ff, #0072ff) !important;
    border: none !important;
    box-shadow: 0 0 20px rgba(0, 198, 255, 0.5);
    transition: all 0.3s ease;
    overflow: hidden;
}

.ai-button:hover {
    transform: scale(1.05);
    box-shadow: 0 0 30px rgba(0, 198, 255, 0.7);
}

.ai-robot-icon {
    width: 32px;
    height: 32px;
    stroke-width: 1.5;
    animation: robotFloat 3s ease-in-out infinite;
}

/* 机器人各部分样式 */
.robot-head,
.robot-body,
.robot-antenna,
.robot-detail {
    stroke: currentColor;
    stroke-linecap: round;
    fill: none;
}

.robot-eye {
    fill: currentColor;
    animation: blinkEyes 4s infinite;
}

.robot-core {
    fill: none;
    stroke: currentColor;
    animation: pulseCore 2s infinite;
}

.robot-antenna-dot {
    fill: currentColor;
    animation: glowAntenna 1.5s infinite;
}

/* 动画定义 */
@keyframes robotFloat {

    0%,
    100% {
        transform: translateY(0);
    }

    50% {
        transform: translateY(-3px);
    }
}

@keyframes blinkEyes {

    0%,
    48%,
    52%,
    100% {
        transform: scaleY(1);
        opacity: 1;
    }

    50% {
        transform: scaleY(0.1);
        opacity: 0.8;
    }
}

@keyframes pulseCore {

    0%,
    100% {
        stroke-width: 1.5;
        opacity: 1;
    }

    50% {
        stroke-width: 2;
        opacity: 0.8;
    }
}

@keyframes glowAntenna {

    0%,
    100% {
        opacity: 1;
        transform: scale(1);
    }

    50% {
        opacity: 0.7;
        transform: scale(1.5);
    }
}

.ai-pulse-ring {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 100%;
    height: 100%;
    border-radius: 50%;
    border: 2px solid rgba(0, 198, 255, 0.3);
    animation: aiPulse 2s cubic-bezier(0.455, 0.03, 0.515, 0.955) infinite;
}

@keyframes aiPulse {
    0% {
        width: 100%;
        height: 100%;
        opacity: 0.8;
    }

    100% {
        width: 150%;
        height: 150%;
        opacity: 0;
    }
}

/* 添加发光效果 */
.ai-button::after {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: radial-gradient(circle, rgba(0, 198, 255, 0.4) 0%, transparent 70%);
    opacity: 0;
    transition: opacity 0.3s ease;
}

.ai-button:hover::after {
    opacity: 1;
}
</style>