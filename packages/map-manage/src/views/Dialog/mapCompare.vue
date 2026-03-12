<script setup lang="ts">
import { ElRow, ElCol, ElButton, ElTooltip, ElSelect, ElOption, ElTable, ElTableColumn, ElForm, ElSlider, ElFormItem, ElInput, ElInputNumber, ElSwitch, ElDivider, inputNumberEmits, ElMessageBox, ElMessage, ElTag, ElProgress, ElTableV2 } from 'element-plus'
import vjmap, { Draw, Map } from 'vjmap';
import { onMounted, onUnmounted, ref, nextTick, toRaw, watch, reactive, computed, h } from "vue"
import { useI18n } from 'vue-i18n';
import { showError } from '../../utils/ui';
import { dialog } from '~/lib/dialog';
import JsonView from '~/views/Dialog/JsonView.vue'
import { useDrag } from '~/lib/drag'
import SelectMapDlg from '~/views/Dialog/SelectMapDlg.vue';

const prop = defineProps({
  context: {
    type: Object,
    required: true
  },
  mapid1: {
    type: String,
    required: true
  },
  version1: {
    type: String,
    required: true
  }
})
const { t } = useI18n();
let mapCompare = ref(null);
const map = prop.context.map;

const showInitMapStyle = ref(false);
// 对比结果数据
const compareResult = ref<any>(null);
const tableData = ref<any[]>([]);
// 加载状态
const isLoading = ref(false);
const loadingProgress = ref(0);
const loadingText = ref(t('mapCompare.loading'));

// 新增：地图选择相关状态
const selectedMapId = ref('');
const compareType = ref(''); // 'entity' 或 'pixel'

// 计算属性：解析选中的地图ID和版本
const mapid2 = computed(() => {
  if (!selectedMapId.value) return '';
  return selectedMapId.value.split("-")[0] || '';
});

const version2 = computed(() => {
  if (!selectedMapId.value) return '';
  return selectedMapId.value.split("-")[1] || '';
});

// 使用拖动功能
const { handleMouseDown, dragStyle } = useDrag({
  triggerSelector: '.title-bar'
});

const close = () => {
  removePathAnimates();
  if (prop.context && prop.context.removeControl) {
    prop.context.removeControl();
  }
}

// 新增：选择地图ID的方法
const selectMapId = async () => {
  const res = await dialog({
    is: SelectMapDlg,
    props: {
      showFooterButton: true,
      dialogify: {
        width: '870px',
        title: t('mapCompare.selectMapTitle')
      },
      refMapId: prop.mapid1,
      refMapVersion: prop.version1
    },
    showBtn: false,
  });
  if (res && res.cancel) return;

  // 处理选择结果
  if (res && res.mapid && res.version) {
    selectedMapId.value = `${res.mapid}-${res.version}`;
  }
}


const flashBounds = (bounds: any) => {
  return new Promise((resolve => {
    const routePath = [];
    routePath.push(bounds.min);
    routePath.push(vjmap.geoPoint([bounds.max.x, bounds.min.y]));
    routePath.push(bounds.max);
    routePath.push(vjmap.geoPoint([bounds.min.x, bounds.max.y]));
    routePath.push(bounds.min);
    let geoLineDatas = [];
    geoLineDatas.push({
      points: map.toLngLat(routePath),
      properties: {
        opacity: 1.0
      }
    })

    let polylines = new vjmap.Polyline({
      data: geoLineDatas,
      lineColor: 'yellow',
      lineWidth: 3,
      lineOpacity: ['get', 'opacity'],
      isHoverPointer: false,
      isHoverFeatureState: false
    });
    polylines.addTo(map);

    vjmap.createAnimation({
      from: 1,
      to: 10,
      duration: 1000,
      onUpdate: (e: any) => {
        const data = polylines.getData();
        // @ts-ignore
        data.features[0].properties.opacity = parseInt(e) % 2 ? 1.0 : 0;
        polylines.setData(data);
      },
      onStop: () => {
        polylines.remove()
        resolve({})
      },
      onComplete: () => {
        polylines.remove()
        resolve({})
      }
    })
  }))
}

const handleRowClick = (row: any) => {
  if (!row || !row.bounds) return;
  let bounds = vjmap.GeoBounds.fromString(row.bounds)
  if (comPareMap1) {
    comPareMap1.fitMapBounds(bounds, {
      padding: 10
    });
  }
  map.fitMapBounds(bounds, {
    padding: {
      top: 100,
      bottom: 50,
      left: 50,
      right: 930,
    }
  });
  flashBounds(bounds);
}

// 处理对比结果数据，转换为表格数据
const processCompareData = (result: any) => {
  const data: any[] = [];
  let idCounter = 0;

  // 处理新增实体
  if (result.addEntities && result.addEntities.length > 0) {
    result.addEntities.forEach((entity: any) => {
      data.push({
        id: `add_${idCounter++}`,
        operation: t('mapCompare.add'),
        operationType: 'add',
        objectid: entity.objectid,
        name: entity.name,
        bounds: entity.bounds,
        differents: null
      });
    });
  }

  // 处理删除实体
  if (result.deleteEntities && result.deleteEntities.length > 0) {
    result.deleteEntities.forEach((entity: any) => {
      data.push({
        id: `delete_${idCounter++}`,
        operation: t('mapCompare.del'),
        operationType: 'delete',
        objectid: entity.objectid,
        name: entity.name,
        bounds: entity.bounds,
        differents: null
      });
    });
  }

  // 处理修改实体
  if (result.modifyEntities && result.modifyEntities.length > 0) {
    result.modifyEntities.forEach((entity: any) => {
      const differentsText = entity.differents ?
        Object.keys(entity.differents).join(', ') : '';

      data.push({
        id: `modify_${idCounter++}`,
        operation: t('mapCompare.modify'),
        operationType: 'modify',
        objectid: entity.objectid,
        name: entity.name,
        bounds: entity.bounds,
        differents: entity.differents,
        differentsText: differentsText
      });
    });
  }

  return data;
};

// 虚拟化表格列配置
const tableColumns = computed(() => [
  {
    key: 'operation',
    title: t('mapCompare.op'),
    dataKey: 'operation',
    width: 80,
    align: 'center' as const,
    cellRenderer: ({ cellData, rowData }: any) => {
      return h(ElTag, {
        type: getOperationTagType(rowData.operationType),
        size: 'small'
      }, () => cellData)
    }
  },
  {
    key: 'objectid',
    title: 'ObjectID',
    dataKey: 'objectid',
    width: 100,
    align: 'center' as const
  },
  {
    key: 'name',
    title: t('mapCompare.type'),
    dataKey: 'name',
    width: 150,
    align: 'center' as const
  },
  {
    key: 'bounds',
    title: t('mapCompare.range'),
    dataKey: 'bounds',
    width: 200
  },
  {
    key: 'differents',
    title: t('mapCompare.diff'),
    dataKey: 'differentsText',
    width: 120,
    align: 'center' as const,
    cellRenderer: ({ rowData }: any) => {
      if (rowData.operationType === 'modify' && rowData.differents) {
        return h(ElTooltip, {
          content: formatDifferentsForTooltip(rowData.differents),
          placement: 'top',
          rawContent: true
        }, {
          default: () => h(ElTag, {
            type: 'warning',
            size: 'small',
            style: 'cursor: pointer;'
          }, () => rowData.differentsText)
        })
      }
      return h('span', '-')
    }
  }
]);

// 虚拟化表格行事件处理器
const rowEventHandlers = {
  onClick: ({ rowData }: any) => {
    handleRowClick(rowData);
  }
};

// 获取操作类型的标签样式
const getOperationTagType = (operationType: string) => {
  switch (operationType) {
    case 'add':
      return 'success';
    case 'delete':
      return 'danger';
    case 'modify':
      return 'warning';
    default:
      return 'info';
  }
};

// 格式化差异内容用于tooltip显示
const formatDifferentsForTooltip = (differents: any) => {
  if (!differents) return '';

  let content = '';
  Object.keys(differents).forEach(key => {
    content += `${key}:<br/>`;
    if (Array.isArray(differents[key])) {
      content += `  原值: ${differents[key][0]}<br/>`;
      content += `  新值: ${differents[key][1]}<br/>`;
    } else {
      content += `  ${differents[key]}<br/>`;
    }
    content += '<br/>';
  });

  return content;
};

// 查看数据
const viewData = async () => {
  await dialog({
    is: JsonView,
    props: {
      json: JSON.stringify(compareResult.value, null, 2),
      showFooterButton: false,
      dialogify: {
        width: '800px',
        title: t('mapCompare.title')
      }
    },
    showBtn: false,
  })
}

// 在id为"map"的div下面创建一个一样大的不同的div，用于新的对图对象的容器id
const createNewMapDivIds = () => {
  removePathAnimates();
  if (comPareMap1) {
    if (comPareMap1.destroy) {
      comPareMap1.destroy();
    } else {
      comPareMap1.remove()
    }
  }
  if (comPareMap2) {
    if (comPareMap2.destroy) {
      comPareMap2.destroy();
    } else {
      comPareMap2.remove()
    }
  }
  // 先清空之前的
  let parentDiv: any = mapCompare.value;
  parentDiv.style.display = "flex";
  parentDiv.style.justifyContent = "space-between"
  while (parentDiv.firstChild) {
    parentDiv.removeChild(parentDiv.firstChild);
  }
  let newMapDiv1 = document.createElement("div");
  newMapDiv1.id = vjmap.RandomID(6);
  newMapDiv1.style.flex = "1";
  newMapDiv1.style.border = "1px solid #fff";
  parentDiv.appendChild(newMapDiv1);

  let newMapDiv2 = document.createElement("div");
  newMapDiv2.id = vjmap.RandomID(6);
  newMapDiv2.style.flex = "1";
  newMapDiv2.style.border = "1px solid #fff";
  parentDiv.appendChild(newMapDiv2);
  return [newMapDiv1.id, newMapDiv2.id];
}

let service = map.getService().clone();
const createCadMap = async (containerId: any, mapid: any, version: any, style: any) => {
  // 地图服务对象
  let svc = service.clone();
  // 打开地图
  let res = await svc.openMap({
    mapid: mapid, // 地图ID
    version: version, // 版本号
    mapopenway: vjmap.MapOpenWay.GeomRender, // 以几何数据渲染方式打开
    style: style
  })
  if (res.error) {
    // 如果打开出错
    showError(res.error)
    return null;
  }
  // 获取地图范围
  let mapExtent = vjmap.GeoBounds.fromString(res.bounds);
  // 根据地图范围建立几何投影坐标系
  let prj = new vjmap.GeoProjection(mapExtent);

  let center = prj.toLngLat(mapExtent.center());
  // 地图对象
  let map = new vjmap.Map({
    container: containerId, // DIV容器ID
    style: svc.rasterStyle(), // 样式，这里是栅格样式
    center: center, // 设置地图中心点
    zoom: 1, // 设置地图缩放级别
    renderWorldCopies: false // 不显示多屏地图
  });

  // 关联服务对象和投影对象
  map.attach(svc, prj);
  // 根据地图本身范围缩放地图至全图显示
  map.fitMapBounds();

  return map;
}

const createMapStyle = (isCompareMap: boolean) => {
  let addStr, delStr, modiStr;
  let maxCount = 2000;
  let showTip = false;
  if (!isCompareMap) {
    if (compareResult.value.addEntities.length == (!isCompareMap ? compareResult.value.mapid1EntityCount : compareResult.value.mapid2EntityCount)) {
      // 全部是新增的
      addStr = '1==1'
    } else {
      let addEntities = compareResult.value.addEntities.slice(0, maxCount);
      let addEntitiesObjectIds = addEntities.map((item: any) => `;${item.objectid};`).join("|") + "|";
      addStr = `objId in '${addEntitiesObjectIds}'`
      showTip = showTip ||compareResult.value.addEntities.length > maxCount;
    }
  } else {
    if (compareResult.value.deleteEntities.length == (!isCompareMap ? compareResult.value.mapid1EntityCount : compareResult.value.mapid2EntityCount)) {
      // 全部是删除的
      delStr = '1==1'
    } else {
      let deleteEntities = compareResult.value.deleteEntities.slice(0, maxCount);
      let deleteEntitiesObjectIds = deleteEntities.map((item: any) => `;${item.objectid};`).join("|") + "|";
      delStr = `objId in '${deleteEntitiesObjectIds}'`
      showTip = showTip ||compareResult.value.deleteEntities.length > maxCount;
    }
  }
  
  if (compareResult.value.modifyEntities.length == (!isCompareMap ? compareResult.value.mapid1EntityCount : compareResult.value.mapid2EntityCount)) {
    // 全部是修改的
    modiStr = '1==1'
  } else {
    let modifyEntities = compareResult.value.modifyEntities.slice(0, maxCount);
    let modifyEntitiesObjectIds = modifyEntities.map((item: any) => `;${item.objectid};`).join("|") + "|";
    modiStr = `objId in '${modifyEntitiesObjectIds}'`
    showTip = showTip ||compareResult.value.modifyEntities.length > maxCount;
  }
  let str = !isCompareMap ? `if (${addStr}) {
    gOutColorRed := 0;gOutColorGreen := 255;gOutColorBlue := 0;gOutColorAlpha := 255;
  }` : `
  if (${delStr}) {
    gOutColorRed := 255;gOutColorGreen := 0;gOutColorBlue := 0;gOutColorAlpha := 255;
  }`
  let expr = `
  var objId := ';' + gInEntityObjId + ';';
  ${str}
  else if (${modiStr}) {
    gOutColorRed := 255;gOutColorGreen := 255;gOutColorBlue := 0;gOutColorAlpha := 255;
  }
  else {
    gOutColorRed := 128;gOutColorGreen := 128;gOutColorBlue := 128;gOutColorAlpha := 3;
  }
  `
  if (showTip) {
    ElMessage.warning(t('mapCompare.tooManyDiffs', { max: maxCount }));
  }
  return {
    name: "styleCompare", // 样式名
    layeron: "", // 所有图层都开
    clipbounds: "", // 默认范围
    backcolor: 0, // 黑色0
    expression: expr
  }
}

let comPareMap1: any = null;
let comPareMap2: any = null;

// 模拟进度更新
const updateProgress = (progress: number, text: string) => {
  loadingProgress.value = progress;
  loadingText.value = text;
};


const fullMap = () => {
  if (!comPareMap1) return;
  comPareMap1.fitMapBounds();
}

const showMapStyle = async () => {
  if (!comPareMap1) return;
  if (!comPareMap2) return;
  showInitMapStyle.value = !showInitMapStyle.value;
  if (showInitMapStyle.value) {
    await comPareMap1.updateStyle(comPareMap1.getService(), vjmap.openMapDarkStyle());
    await comPareMap2.updateStyle(comPareMap2.getService(), vjmap.openMapDarkStyle());
  } else {
    await comPareMap1.updateStyle(comPareMap1.getService(), createMapStyle(false));
    await comPareMap2.updateStyle(comPareMap2.getService(), createMapStyle(true));
  }
}


// 新增：执行地图实体比对
const executeEntityCompare = async () => {
  if (!selectedMapId.value) {
    ElMessage.warning(t('mapCompare.selectMapFirst'));
    return;
  }
  if (prop.mapid1 == mapid2.value && prop.version1 == version2.value) {
    ElMessage.warning(t('mapCompare.sameMapWarn'));
    return;
  }
  try {
    compareType.value = 'entity';
    isLoading.value = true;
    if (map.logInfo) map.logInfo(t('mapCompare.fetching'), "success", 2000);

    updateProgress(10, t('mapCompare.connecting'));
    let svc = map.getService().clone();

    updateProgress(30, t('mapCompare.comparing'));
    let result = await svc.execCommand("mapCompare", {
      mapid1: prop.mapid1,
      version1: prop.version1,
      mapid2: mapid2.value,
      version2: version2.value
    }, "_null", "v1");

    if (result.error) {
      showError(result.error);
      isLoading.value = false;
      return;
    }

    updateProgress(50, t('mapCompare.processingResult'));
    // 保存对比结果并处理表格数据
    compareResult.value = result;
    tableData.value = processCompareData(result);

    updateProgress(70, t('mapCompare.creatingContainer'));
    let newMapIds = createNewMapDivIds();

    let mapId1 = prop.mapid1;
    let mapId2 = mapid2.value;

    updateProgress(85, t('mapCompare.loadingMap1'));
    comPareMap1 = await createCadMap(newMapIds[0], mapId1, prop.version1, createMapStyle(false))

    updateProgress(95, t('mapCompare.loadingMap2'));
    comPareMap2 = await createCadMap(newMapIds[1], mapId2, version2.value, createMapStyle(true))

    // @ts-ignore 
    let cancelCB = vjmap.syncMaps(comPareMap1, comPareMap2); // 返回取消同步的回调函数

    updateProgress(100, t('mapCompare.loadComplete'));

    // 延迟一下再隐藏进度条，让用户看到100%
    setTimeout(() => {
      isLoading.value = false;
    }, 500);

  } catch (error) {
    console.error('Map compare error:', error);
    showError(t('mapCompare.compareError'));
    isLoading.value = false;
  }
}

let addPathAnimates: any[] = []
const drawPolygons = (curMap: any, points: any, color: string) => {
  if (points.length === 0) return;
  points.forEach((p: any) => p.push(p[0]));// 闭合
  let polygons = points.map((p: any) => {
    return {
      points: curMap.toLngLat(p),
      properties: {
        color: color
      }
    }
  })
  addPathAnimates.push(vjmap.createAntPathAnimateLineLayer(curMap, polygons, {
    fillColor1: color,
    fillColor2: "#0ffb",
    canvasWidth: 128,
    canvasHeight: 32,
    frameCount: 4,
    lineWidth: 2,
    lineOpacity: 0.6
  }));
}

const removePathAnimates = () => {
  addPathAnimates.forEach((item: any) => {
    item.stopAnimation();
    item.remove();
  });
  addPathAnimates = [];
}

// 新增：执行地图像素比对
const executePixelCompare = async () => {
  if (!selectedMapId.value) {
    ElMessage.warning(t('mapCompare.selectMapFirst'));
    return;
  }

  if (prop.mapid1 == mapid2.value && prop.version1 == version2.value) {
    ElMessage.warning(t('mapCompare.sameMapWarn'));
    return;
  }
  try {
    compareType.value = 'pixel';
    isLoading.value = true;
    if (map.logInfo) map.logInfo(t('mapCompare.fetching'), "success", 2000);

    updateProgress(10, t('mapCompare.connecting'));
    let svc = map.getService().clone();

    updateProgress(30, t('mapCompare.pixelComparing'));

    // 获取两个图的范围
    let metadata1 = await svc.metadata(prop.mapid1, prop.version1);
    let bounds1 = vjmap.GeoBounds.fromString(metadata1.bounds);
    let bounds = bounds1.clone();
    let metadata2 = await svc.metadata(mapid2.value, version2.value);
    let bounds2 = vjmap.GeoBounds.fromString(metadata2.bounds);
    // 更新范围，求出最大的图形范围
    bounds.updateByBounds(bounds2);
    let layer1, layer2;
    let showStyle: any = {
      color: 0
    }
    if (bounds1.isIntersect(bounds2) || bounds1.isIntersect(bounds2) || bounds2.isIntersect(bounds1) || bounds2.isIntersect(bounds1) ||
      (bounds1.min.equals(bounds2.min) && bounds1.max.equals(bounds2.max))) {
      // 用两个图的最大范围做为样式去比对
      let style1 = await svc.createStyle({
        backcolor: 0,
        clipbounds: bounds.toArray()
      }, prop.mapid1, prop.version1)
      layer1 = style1.stylename;

      let style2 = await svc.createStyle({
        backcolor: 0,
        clipbounds: bounds.toArray()
      }, mapid2.value, version2.value)
      layer2 = style2.stylename;
      showStyle.clipbounds = bounds.toArray()
    }

    // 地图比较不同
    let result = await svc.cmdMapDiff({
      // 要比较图1的图名称
      mapid1: prop.mapid1,
      // 要比较图1的图版本，如为空，表示是最新版本
      version1: prop.version1,
      // 要比较图2的图名称，图名称可以和mapid1不一样
      mapid2: mapid2.value,
      // 要比较图2的图版本，如为空，表示是最新版本 
      version2: version2.value,
      layer1,
      layer2
    })

    if (result.error) {
      showError(result.error);
      isLoading.value = false;
      return;
    }

    // 统一下输出格式
    result.modify = result.modify || [];
    result.modifyEntities = result.modify.map((item: any) => {
      return {
        objectid: '',
        bounds: vjmap.GeoBounds.fromDataExtent(item).toString(),
        name: ""
      }
    });

    result.del = result.del || [];
    result.addEntities = result.del.map((item: any) => {
      return {
        objectid: '',
        bounds: vjmap.GeoBounds.fromDataExtent(item).toString(),
        name: ""
      }
    });

    result.new = result.new || [];
    result.deleteEntities = result.new.map((item: any) => {
      return {
        objectid: '',
        bounds: vjmap.GeoBounds.fromDataExtent(item).toString(),
        name: ""
      }
    });

    updateProgress(50, t('mapCompare.processingResult'));
    // 保存对比结果并处理表格数据
    compareResult.value = result;
    tableData.value = processCompareData(result);

    updateProgress(70, t('mapCompare.creatingContainer'));
    let newMapIds = createNewMapDivIds();

    let mapId1 = prop.mapid1;
    let mapId2 = mapid2.value;

    updateProgress(85, t('mapCompare.loadingMap1'));
    comPareMap1 = await createCadMap(newMapIds[0], mapId1, prop.version1, showStyle)

    updateProgress(95, t('mapCompare.loadingMap2'));
    comPareMap2 = await createCadMap(newMapIds[1], mapId2, version2.value, showStyle)

    // @ts-ignore 
    let cancelCB = vjmap.syncMaps(comPareMap1, comPareMap2); // 返回取消同步的回调函数

    updateProgress(100, t('mapCompare.loadComplete'));
    if (result.modify.length === 0) {
      ElMessage.success(t('mapCompare.noDiff'));
      return;
    }

    await comPareMap1.onLoad();
    await comPareMap2.onLoad();

    // 修改的部分
    drawPolygons(comPareMap1, result.modify, "#ff0");
    drawPolygons(comPareMap2, result.modify, "#ff0");
    drawPolygons(comPareMap2, result.new, "#f00");
    drawPolygons(comPareMap1, result.del, "#0f0");

    // 延迟一下再隐藏进度条，让用户看到100%
    setTimeout(() => {
      isLoading.value = false;
    }, 500);

  } catch (error) {
    console.error('Map compare error:', error);
    showError(t('mapCompare.compareError'));
    isLoading.value = false;
  }
}
</script>


<template>
  <div class="dialog-form" :style="dragStyle">
    <el-row :gutter="0">
      <el-col :span="24" style="padding: 0; margin: 0; width: 100%;">
        <div class="title-bar" @mousedown="handleMouseDown">
          <h2 style="margin: 4px;">{{ t('mapCompare.title') }}</h2>
          <div>
            <el-button v-if="compareType == 'entity'" @click="showMapStyle" type="primary" size="small"
              style="margin-right: 10px;">{{ showInitMapStyle ? t('mapCompare.showCompareStyle') : t('mapCompare.showInitStyle') }}</el-button>
            <el-button @click="fullMap" type="primary" size="small" style="margin-right: 10px;">{{ t('mapCompare.fullMap') }}</el-button>
            <el-button @click="viewData" type="primary" size="small" style="margin-right: 10px;">{{ t('mapCompare.viewDetail') }}</el-button>
            <el-button @click="close">{{ t('mapCompare.close') }}</el-button>
          </div>
        </div>
      </el-col>
    </el-row>
    <div class="form-container">
      <!-- 地图对比视图 -->
      <div class="map-container">
        <!-- 新增：地图比对控制栏 -->
        <div class="compare-control-bar">
          <div class="map-select-section">
            <span class="control-label">{{ t('mapCompare.selectMapIdPrompt') }}</span>
            <div class="input-with-button">
              <el-input v-model="selectedMapId" :placeholder="t('mapCompare.selectPlaceholder')" size="small"
                style="width: 200px;" />
              <el-button @click="selectMapId" size="small" type="primary" style="margin-left: 8px;">
                {{ t('mapCompare.select') }}
              </el-button>
            </div>
          </div>
          <div class="compare-buttons">
            <el-button @click="executeEntityCompare" type="success" size="small">
              {{ t('mapCompare.entityCompare') }}
            </el-button>
            <el-button @click="executePixelCompare" type="warning" size="small">
              {{ t('mapCompare.pixelCompare') }}
            </el-button>
          </div>
        </div>

        <!-- 地图容器 -->
        <div class="map-content">
          <!-- 加载进度条 - 绝对定位覆盖 -->
          <div v-if="isLoading" class="loading-overlay">
            <div class="loading-content">
              <el-progress :percentage="loadingProgress" :stroke-width="8" status="success" :show-text="true"
                class="progress-bar">
              </el-progress>
              <div class="loading-text">{{ loadingText }}</div>
            </div>
          </div>

          <!-- 地图标题 - 绝对定位 -->
          <div class="map-title-left">
            {{ prop.mapid1 }} - {{ prop.version1 }}
          </div>
          <div class="map-title-right">
            {{ mapid2 }} - {{ version2 }}
          </div>

          <div id="mapCompare" ref="mapCompare"></div>
        </div>
      </div>

      <!-- 下方区域：表格和统计信息 -->
      <div class="bottom-container">
        <!-- 对比结果表格 -->
        <div class="table-container">
          <el-table-v2 :columns="tableColumns" :data="tableData" :width="650" :height="200" :row-height="32"
            :row-event-handlers="rowEventHandlers" row-key="id" fixed />
        </div>

        <!-- 统计信息 -->
        <div class="stats-container" v-if="compareResult">
          <div class="stats-title">{{ t('mapCompare.statsTitle') }}</div>
          <div class="stats-content">

            <div class="stat-item">
              <span class="stat-label">{{ t('mapCompare.statAdd') }}</span>
              <span class="stat-value add">{{ compareResult.addEntities?.length || 0 }}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">{{ t('mapCompare.statDel') }}</span>
              <span class="stat-value delete">{{ compareResult.deleteEntities?.length || 0 }}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">{{ t('mapCompare.statModify') }}</span>
              <span class="stat-value modify">{{ compareResult.modifyEntities?.length || 0 }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>


<style scoped>
.dialog-form {
  position: absolute;
  top: 0;
  right: 0;
  width: 900px;
  height: 700px;
  background-color: white;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
  z-index: 1000;
  padding: 0;
  border-radius: 8px;
  overflow: hidden;
}

.title-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  cursor: move;
  user-select: none;
  padding: 8px 16px;
  background-color: #f5f7fa;
  border-bottom: 1px solid #e4e7ed;
  width: 100%;
  box-sizing: border-box;
}

.form-container {
  height: calc(100% - 60px);
  padding: 5px;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.map-container {
  flex: 1;
  display: flex;
  flex-direction: column;
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  overflow: hidden;
  min-height: 300px;
}

.compare-control-bar {
  padding: 6px 6px;
  background-color: #f5f7fa;
  border-bottom: 1px solid #e4e7ed;
  display: flex;
  justify-content: flex-start;
  align-items: center;
  min-height: 20px;
  gap: 16px;
}

.map-select-section {
  display: flex;
  align-items: center;
  gap: 8px;
}

.control-label {
  font-weight: 500;
  font-size: 14px;
  color: #333;
  white-space: nowrap;
}

.input-with-button {
  display: flex;
  align-items: center;
}

.compare-buttons {
  display: flex;
  align-items: center;
  gap: 12px;
}

.map-content {
  flex: 1;
  position: relative;
}

/* 绝对定位的地图标题 */
.map-title-left {
  position: absolute;
  top: 8px;
  left: 8px;
  background-color: rgba(0, 0, 0, 0.7);
  color: white;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
  z-index: 100;
  pointer-events: none;
}

.map-title-right {
  position: absolute;
  top: 8px;
  right: 8px;
  background-color: rgba(0, 0, 0, 0.7);
  color: white;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
  z-index: 100;
  pointer-events: none;
}

.loading-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(255, 255, 255, 0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

#mapCompare {
  width: 100%;
  height: 100%;
  background-color: rgb(2, 43, 79);
}

.loading-content {
  text-align: center;
  width: 300px;
}

.progress-bar {
  margin-bottom: 16px;
}

.loading-text {
  font-size: 14px;
  color: #666;
  margin-top: 8px;
}

.bottom-container {
  display: flex;
  gap: 3px;
  height: 220px;
}

.table-container {
  flex: 1;
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  overflow: hidden;
}

.stats-container {
  width: 200px;
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  overflow: hidden;
  background-color: #f8f9fa;
}

.stats-title {
  padding: 8px 12px;
  background-color: #f5f7fa;
  border-bottom: 1px solid #e4e7ed;
  font-weight: 500;
  font-size: 14px;
  color: #333;
  text-align: center;
}

.stats-content {
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.stat-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 0;
}

.stat-label {
  font-size: 12px;
  color: #666;
  font-weight: 500;
}

.stat-value {
  font-size: 14px;
  font-weight: bold;
  color: #333;
}

.stat-value.add {
  color: #67c23a;
}

.stat-value.delete {
  color: #f56c6c;
}

.stat-value.modify {
  color: #ebc230;
}

/* 虚拟化表格样式 */
:deep(.el-table-v2__row:hover) {
  background-color: #f5f7fa !important;
}

:deep(.el-table-v2__row) {
  cursor: pointer;
}

:deep(.el-tooltip__content) {
  white-space: pre-line;
  max-width: 300px;
}
</style>
