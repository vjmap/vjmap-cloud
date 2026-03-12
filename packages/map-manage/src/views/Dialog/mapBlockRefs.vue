<script setup lang="ts">
import { ElRow, ElCol, ElButton, ElTooltip, ElSelect, ElOption, ElTable, ElTableColumn, ElForm, ElSlider, ElFormItem, ElInput, ElInputNumber, ElSwitch, ElDivider, inputNumberEmits, ElMessageBox, ElMessage } from 'element-plus'
import vjmap, { Draw, Map } from 'vjmap';
import { onMounted, onUnmounted, ref, nextTick, toRaw, watch, reactive } from "vue"
import { useI18n } from 'vue-i18n';
import { showError } from '../../utils/ui';
import { dialog } from '~/lib/dialog';
import JsonView from '~/views/Dialog/JsonView.vue'
import { useDrag } from '~/lib/drag'

const { t } = useI18n();
const prop = defineProps({
  context: {
    type: Object,
    required: true
  }
})

const map = prop.context.map;

let polygonOverlay: any = null;
// 块参照数据
const blockRefsData: any = ref([])

// 当前选中的行
const currentSelectedRow = ref<any>(null)

// 所有块是否显示
const allBlocksVisible = ref(true)

// 使用拖动功能
const { handleMouseDown, dragStyle } = useDrag({
  triggerSelector: '.title-bar'
});

const close = () => {
  if (prop.context && prop.context.removeControl) {
    prop.context.removeControl();
  }
  removeAntPathAnimateLine();
  if (polygonOverlay) {
    polygonOverlay.remove();
    polygonOverlay = null;
  }
}

onMounted(() => {
  detectAllBlockRefsObjects();
});



const removeAntPathAnimateLine = () => {
  if (map._blockRefsAntPathAnimateLine) {
    map._blockRefsAntPathAnimateLine.stopAnimation();
    map._blockRefsAntPathAnimateLine.remove();
    delete map._blockRefsAntPathAnimateLine;
  }
}


// 格式化函数
const formatPosition = (position: number[]) => {
  if (!position || !Array.isArray(position)) return '';
  return `[${position[0]?.toFixed(2) || 0}, ${position[1]?.toFixed(2) || 0}]`;
}

const formatRotate = (rotate: number) => {
  if (typeof rotate !== 'number') return '';
  return `${(rotate * 180 / Math.PI).toFixed(2)}°`;
}

const formatScale = (scale: number[]) => {
  if (!scale || !Array.isArray(scale)) return '';
  return `[${scale[0]?.toFixed(3) || 1}, ${scale[1]?.toFixed(3) || 1}, ${scale[2]?.toFixed(3) || 1}]`;
}

const detectAllBlockRefsObjects = async () => {
  try {
    removeAntPathAnimateLine();
    let svc = map.getService();
    let metadata = await svc.metadata();
    let blockReferences = []
    if("blockReferences" in metadata) {
      let blockRefs = metadata.blockReferences;
      if (blockRefs) {
        blockReferences = JSON.parse(blockRefs);
      }
    } else {
      if (map.logInfo) map.logInfo(t('mapBlockRefs.fetching'), "success", 2000);
      // 旧版本中元数据中没有块参照实体，只能通过表达式查询下
      let query = await svc.exprQueryFeature({
          /// 以下是查所有块。如果要查询某个具体的块名可以这样写  expr: `gOutReturn := if((gInFeatureType == 'AcDbBlockReference' and gInAttrs4 == '您要查询的块名称'), 1, 0);`,
          expr: `gOutReturn := if((gInFeatureType == 'AcDbBlockReference'), 1, 0);`,
          fields: "", // 为空的话，表达所有字段
          geom: false, // 内存模式
          useCache: true,
          limit: 1000000 // 数量大些，相当于查找所有的
      })
      if (query.error) {
          ElMessage({
            type: 'error',
            message: query.error,
          })
          return
      }
      blockReferences = query.result.map((r: any) => {
        return {
          objectId: r.objectid,
          blockName: r.blockname,
          layerName: r.layername,
          bounds: r.bounds,
          position: r.positon,
          ...r
        };
      });
    }
    // 保存数据到响应式变量
    blockRefsData.value = blockReferences;
    let data = getData();
    createAntPathAnimateLine(data);
    createHighlightBlocks(data);
    ElMessage({
        type: 'success',
        message: t('mapBlockRefs.foundCount', { count: blockReferences.length }),
    })
    // 处理识别结果
  } catch (error) {
    showError(t('mapBlockRefs.fetchFailed') + (error as any).message);
  }
}

const createHighlightBlocks = (data: any) => {
  let polygons = data
  let polygon = new vjmap.Polygon({
      data: polygons,
      fillColor: ['case', ['to-boolean', ['feature-state', 'hover']], '#0ff', '#f00'],
      // 一开始不显示这个多边形，可以把透明度设置为0,鼠标移上去才会显示多边形
      fillOpacity: ['case', ['to-boolean', ['feature-state', 'hover']], 0.1, 0.0],
      fillOutlineColor: ['get', 'color'],
      isHoverPointer: true,
      isHoverFeatureState: true
  });
  polygon.addTo(map);
  polygon.hoverPopup((f: any, popup: any) => {
      let bounds = vjmap.GeoBounds.fromDataExtent(f);
      popup.setLngLat([bounds.center().x, bounds.max.y]);//可以在此调整popup位置，如设置到此实体的上部中间
      return `<h3>${t('mapBlockRefs.popupBlockName')}: ${f.properties.blockName}</h3>${t('mapBlockRefs.popupLayerName')}: ${f.properties.layerName}<br>${t('mapBlockRefs.popupObjectId')}: ${f.properties.objectId}${f.properties.attributeDef ? '<br>' + t('mapBlockRefs.popupAttr') + ': ' + f.properties.attributeDef : ''}`
  }, { anchor: 'bottom' });
  polygonOverlay = polygon;
}

const createAntPathAnimateLine = (data: any) => {
  removeAntPathAnimateLine();
  let antPathAnimateLine = vjmap.createAntPathAnimateLineLayer(map, data, {
        fillColor1: "#f00",
        fillColor2: "#0ff",
        canvasWidth: 128,
        canvasHeight: 32,
        frameCount: 4,
        lineWidth: 2,
        lineOpacity: 0.8
    });
    // @ts-ignore
    map._blockRefsAntPathAnimateLine = antPathAnimateLine;
}

const handleRowClick = (row: any) => {
  currentSelectedRow.value = row;
  if (!row || !row.bounds) return;
  let bounds = vjmap.GeoBounds.fromString(row.bounds)
  map.fitMapBounds(bounds, {
    padding: 150
  });
  if (allBlocksVisible.value) {
    createAntPathAnimateLine( getData(row.blockName));
  }
}

const getData = (blockName?: string) => {
    let geoDatas = [];
    for (let i = 0; i < blockRefsData.value.length; i++) {
        if (blockName && blockRefsData.value[i].blockName != blockName) continue;
        const bounds = vjmap.GeoBounds.fromString(blockRefsData.value[i].bounds)
        const pts = bounds.toPointArray();
        pts.push(pts[0])

        geoDatas.push({
            points: map.toLngLat(pts.map(p => vjmap.geoPoint(p))),
            properties: {
                color: "#ff0000",
                ...blockRefsData.value[i]
            }
        })
    }
    return geoDatas;
}

// 显示/隐藏所有块
const toggleAllBlocks = (visible: boolean) => {
  if (visible) {
      if (!allBlocksVisible.value) {
        createAntPathAnimateLine(getData());
        allBlocksVisible.value = true;
      }
    } else {
      if (allBlocksVisible.value) {
        removeAntPathAnimateLine();
        allBlocksVisible.value = false;
      }
    }
}


// 查看数据
const viewData = async () => {
  let val = JSON.stringify(blockRefsData.value || [], null, 4)
  await dialog({
    is: JsonView,
    props: {
      json: val,
      showFooterButton: false,
      dialogify: {
        width: '800px',
        title: t('mapBlockRefs.title')
      }
    },
    showBtn: false,
  })
}

const delHighlight = () => {
  if (polygonOverlay) {
    polygonOverlay.remove();
    polygonOverlay = null;
  }
}
</script>


<template>
  <div class="dialog-form"
    :style="dragStyle">
    <el-row :gutter="0">
      <el-col :span="24" style="padding: 0; margin: 0; width: 100%;">
        <div class="title-bar" @mousedown="handleMouseDown">
          <h2 style="margin: 4px;">{{ t('mapBlockRefs.title') }}</h2>
          <el-button @click="close" style="margin-left: 20px;">{{ t('mapBlockRefs.close') }}</el-button>
        </div>
      </el-col>
    </el-row>
    <div class="form-container">
      <!-- 操作按钮行 -->
      <div class="button-row">
        <el-button 
          type="primary" 
          size="small" 
          @click="() => toggleAllBlocks(true)">
          {{ t('mapBlockRefs.showAll') }}
        </el-button>
        <el-button 
          type="primary" 
          size="small" 
          @click="() => toggleAllBlocks(false)">
          {{ t('mapBlockRefs.hideAll') }}
        </el-button>
        <el-button 
          type="primary" 
          size="small" 
          @click="delHighlight">
          {{ t('mapBlockRefs.removeHighlight') }}
        </el-button>
        <el-button 
          type="success" 
          size="small" 
          @click="viewData">
          {{ t('mapBlockRefs.viewData') }}
        </el-button>
      </div>
      
      <el-table 
        :data="blockRefsData" 
        style="width: 100%"
        height="380"
        stripe
        border
        @row-click="handleRowClick"
        size="small">
        <el-table-column 
          prop="blockName" 
          :label="t('mapBlockRefs.blockName')" 
          width="100"
          sortable
          show-overflow-tooltip>
        </el-table-column>
        <el-table-column 
          prop="objectId" 
          :label="t('mapBlockRefs.objectId')" 
          width="80"
          sortable
          show-overflow-tooltip>
        </el-table-column>
        <el-table-column 
          prop="layerName" 
          :label="t('mapBlockRefs.layerName')" 
          width="120"
          sortable
          show-overflow-tooltip>
        </el-table-column>
        <el-table-column 
          prop="bounds" 
          :label="t('mapBlockRefs.bounds')" 
          width="180"
          show-overflow-tooltip>
        </el-table-column>
        <el-table-column 
          :label="t('mapBlockRefs.position')" 
          width="140"
          show-overflow-tooltip>
          <template #default="scope">
            <span>{{ formatPosition(scope.row.position) }}</span>
          </template>
        </el-table-column>
        <el-table-column 
          prop="rotate" 
          :label="t('mapBlockRefs.rotate')" 
          width="100"
          sortable
          show-overflow-tooltip>
          <template #default="scope">
            <span>{{ formatRotate(scope.row.rotate) }}</span>
          </template>
        </el-table-column>
        <el-table-column 
          :label="t('mapBlockRefs.scale')" 
          width="160"
          sortable
          show-overflow-tooltip>
          <template #default="scope">
            <span>{{ formatScale(scope.row.scale) }}</span>
          </template>
        </el-table-column>
      </el-table>
    </div>
  </div>
</template>


<style scoped>
.dialog-form {
  position: absolute;
  top: 0;
  right: 0;
  width: 365px;
  height: 520px;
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
  padding: 8px;
  background-color: #f5f7fa;
  border-bottom: 1px solid #e4e7ed;
  width: 100%;
  box-sizing: border-box;
}

.form-container {
  height: 470px;
  overflow-y: auto;
  padding: 15px;
}

.el-button:hover {
  color: #000 !important;
}

.el-divider {
  margin: 10px 0;
}

.button-row {
  display: flex;
  gap: 4px;
  margin-bottom: 15px;
  flex-wrap: nowrap;
}

.button-row .el-button {
  font-size: 12px;
  padding: 5px 6px;
  white-space: nowrap;
}

.button-row .el-button:nth-child(1) {
  flex: 0 0 90px;
}

.button-row .el-button:nth-child(2) {
  flex: 0 0 80px;
}

.button-row .el-button:nth-child(3) {
  flex: 0 0 70px;
}

</style>
