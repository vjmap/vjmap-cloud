<script setup lang="ts">
import {ElRow, ElButton, ElTable,ElTableColumn } from 'element-plus'
import { createAntPathAnimateLineLayer, GeoBounds , Map} from 'vjmap'
import { onMounted, onUnmounted, ref, nextTick, computed } from "vue"
import { useI18n } from 'vue-i18n'

const { t } = useI18n();
const prop = defineProps({
  index: {
        type: Number,
        required: true
  },
  data: {
     type: Object,
     required: true
  },
  context: {
     type: Object,
     required: true
  }
})

const tableData: any = []
for(let r  = 0;r < prop.data.datas.length; r++) {
  let row = prop.data.datas[r]
  let item: any = {}
  for(let n = 0; n < row.length; n++) {
    let text = row[n];
    if (text == "") text = "　";// 如果没有值，用个全角空格，防止单元格没内容行高不对，不好计算位置 
    item["col_" + n] = text;
  }
  item["index"] = r;
  tableData.push(item);
}
const columns = computed(() => {
  const cols: any[] = [];
  for (let n = 0; n < prop.data.colCount; n++) {
    cols.push({
      index: n,
      prop: "col_" + n,
      label: t('tableInfo.col', { n: n + 1 }),
      width: (prop.data.colCount <= 4 ? (600 / prop.data.colCount) : 150)
    });
  }
  return cols;
});

const mergedAllCells: any = {}; // 已合并的单元格
const mergedCells = new Set(); // 已合并的单元格(不包括合并的第一个cell)
for(let cell in prop.data.spans) {
  let span = prop.data.spans[cell];
  let cells = cell.split("_");
  let vals = span.split(",");
  if (cells.length == 2 && vals.length == 2) {
    let row = +cells[0];
    let col = +cells[1];
    let rowspan = +vals[1];
    let colspan = +vals[0];
    for(let r = 0; r < rowspan; r++) {
      for(let c = 0; c < colspan; c++) {
        mergedAllCells[`${row + r}_${col + c}`] = [row, col, rowspan, colspan]
        if (r == 0 && c == 0) continue; // 自己不加
        mergedCells.add(`${row + r}_${col + c}`)
      }
    }
  }
}
const objectSpanMethod = ({
  row,
  column,
  rowIndex,
  columnIndex,
}: any) => {
  let colIndex = columnIndex + 1;
  let rowIdx  = rowIndex + 1;
  let key = `${rowIdx}_${colIndex}`
  let val = prop.data.spans[key];
  if (val) {
    let vals = val.split(",");
    if (vals.length == 2) {
      return {
        rowspan: +vals[1],
        colspan: +vals[0],
      }
    }
  } else {
    if (mergedCells.has(key)) {
      // 如果是合并的单元格
      return {
        rowspan: 0,
        colspan: 0,
      }
    }
  }
  return {
      rowspan: 1,
      colspan: 1,
    }
}

const close = () => {
  if (prop.context && prop.context.control) {
    prop.context.map?.removeControl(prop.context.control);
    prop.context.control = null;
  }
}

const clearTable = () => {
  if (prop.context) {
    let idx = prop.context.geoDatas.features.findIndex((e: any) => e.id == prop.index);
    if (idx >= 0) {
      prop.context.geoDatas.features.splice(idx, 1);
      prop.context.polygons.setData(prop.context.map.toLngLat(prop.context.geoDatas));
      close();
    }
  }
}

const clearAllTables = () => {
  if (prop.context) {
    prop.context.polygons.remove();
    close();
  }
}

const tableRef: any = ref(null);
onMounted(async () => {
  await nextTick()
  let tableBounds = GeoBounds.fromDataExtent(prop.context.geoDatas.features[prop.index].geometry.coordinates[0]);
  showBounds(prop.context.map, tableBounds)
  if (prop.context?.position) {
    // 如果一开始有位置则先定位到此表格
    let left = 0;
    for(let n = 0; n < prop.data.cols.length; n++) {
      if (prop.context.position.x < +prop.data.cols[n]) {
        break;
      }
      left += columns.value[n].width;
    }
    let top = 0;
    for(let n = 0; n < prop.data.rows.length; n++) {
      if (prop.context.position.y > +prop.data.rows[n]) {
        break;
      }
      top += 40;
    }
    setTimeout(() => {
    tableRef.value?.scrollTo({
      top: top > 35 ? top - 35 : 0,
      left: left > 160 ? left - 160 : 0,
    });
  }, 500)
  }
  
})

let drawBounds: any;
// 单元格点击时定位到图中相应的位置去
const cellClick = (row: any, column: any, cell: HTMLTableCellElement, event: Event) => {
  let r = row.index;
  let c = column.no;
  if (c >= prop.data.cols.length - 1) return;
  if (r >= prop.data.rows.length - 1) return;
  let c2 = c + 1;
  let r2 = r + 1;
  let colIndex = c + 1;
  let rowIdx  = r + 1;
  let key = `${rowIdx}_${colIndex}`
  
  if (key in mergedAllCells) {
    // 如果是合并单元格
    let v = mergedAllCells[key];
    r = v[0] - 1;
    c = v[1] - 1;
    r2 = r + v[2];
    c2 = c + v[3];
  }

  
  let x1 = +prop.data.cols[c]
  let x2 = +prop.data.cols[c2];
  let y1 = +prop.data.rows[r]
  let y2 = +prop.data.rows[r2];
  let pt = [(x1 + x2) / 2, (y1 + y2) / 2];
  prop.context.map.setCenter(prop.context.map.toLngLat(pt))

  // @ts-ignore
  showBounds(prop.context.map, GeoBounds.fromCenterWH(pt, x2 - x1, y1 - y2))

  // 过五秒后自己删除
  setTimeout(() => {
    if (drawBounds) {
        drawBounds.remove();
        drawBounds = null;
    }
  }, 5000)
}

const showBounds = (map: Map, bounds: GeoBounds) => {
    if (drawBounds) {
        drawBounds.remove();
        drawBounds = null;
    }
    if (!bounds) return;
    let points = [bounds.toPointArray()];
    points.forEach((p: any) => p.push(p[0]));// 闭合
    let polygons = points.map((p: any) => {
        return {
            points: map.toLngLat(p),
            properties: {
                color: "#f00"
            }
        }
    })
    drawBounds = createAntPathAnimateLineLayer(map, polygons, {
        fillColor1: "#f00",
        fillColor2: "#0ffb",
        canvasWidth: 128,
        canvasHeight: 32,
        frameCount: 4,
        lineWidth: 4,
        lineOpacity: 0.5
    });
}

const goToNextTable = () => {
  let idx = prop.index;
  idx++;
  if (idx >= prop.context.geoDatas.features.length) {
    idx = 0;
  }
  let tableBounds = GeoBounds.fromDataExtent(prop.context.geoDatas.features[idx].geometry.coordinates[0]);
  //prop.context.map.fitMapBounds(tableBounds, {padding: 200});
  prop.context.map.setCenter(prop.context.map.toLngLat(tableBounds.center()))
  prop.context.showPopup(idx);
}

onUnmounted(() => {
  if (drawBounds) {
        drawBounds.remove();
        drawBounds = null;
    }
})
</script>



<template>
  <div style="background-color: white;" class="tableinfo">
    <el-row>
    <el-button  @click="close()">{{ t('tableInfo.close') }}</el-button>
    <el-button  @click="clearTable()">{{ t('tableInfo.clearTable') }}</el-button>
    <el-button  @click="clearAllTables()">{{ t('tableInfo.clearAllTables') }}</el-button>
    <el-button  v-if="prop.context.geoDatas.features.length > 1" @click="goToNextTable()">{{ t('tableInfo.goToNextTable') }}</el-button>
    </el-row>
    <div :id="'table-info-'+prop.index"  style="width: 600px;height: 360px; ">
      <el-table 
        ref="tableRef"
        :data="tableData" 
        :span-method="objectSpanMethod"
        :stripe="true"
        :show-overflow-tooltip=true
        :show-header=false
        :highlight-current-row ="true"
        :scrollbar-always-on="true"
        @cell-click="cellClick"
        border 
        style="width: 100%;height: 360px;">
        <el-table-column
        v-for="column in columns"
        :key="column.index"
        :prop="column.prop"
        :label="column.label"
        :width="column.width+'px'"
      ></el-table-column>
    </el-table>
    </div>
  </div>
</template>


<style>
.tableinfo .el-scrollbar__bar.is-horizontal {
    height: 14px !important; 
    top: 374px !important; /* 根据需求调整 */
    position: fixed !important; /* 避免使用 fixed */
}

.tableinfo .el-scrollbar__bar.is-vertical {
    width: 14px !important; 
}


</style>




