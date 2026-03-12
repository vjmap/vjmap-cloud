<template>
<div class="wrapper">
     <div class="editor editor-col">
        <div>{{ t('dataDisplayDlg.dataHint') }}</div>
        <monaco-editor class="editor-content-data" :value="dataValue" ref="dataEditor"></monaco-editor>
        <el-space wrap class="btngroup">
            <el-button type="primary" plain @click="item.click(map, dataEditor, btnCtx)" v-for="item in dataButtons">{{item.name}}</el-button>
           
            <el-select v-model="selectionMode" :placeholder="t('dataDisplayDlg.selectionModePlaceholder')" style="width: 120px;">
                <el-option :label="t('dataDisplayDlg.selectionRect')" value="rect"></el-option>
                <el-option :label="t('dataDisplayDlg.selectionPoint')" value="point"></el-option>
                <el-option :label="t('dataDisplayDlg.selectionPolygon')" value="polygon"></el-option>
            </el-select>
      
        </el-space>
    </div>
    <div class="drawtool">
        <div class="drawtool-inner">
        <el-scrollbar class="collapse">
            <el-collapse v-model="activeNames">
                <el-collapse-item :title="t('dataDisplayDlg.collapsePoint')" name="point">
                    <el-space wrap>
                        <el-button type="primary" plain @click="item.click(codeEditor)" v-for="item in pointButtons">{{item.name}}</el-button>
                    </el-space>
                </el-collapse-item>
                <el-collapse-item :title="t('dataDisplayDlg.collapseLine')" name="linestring">
                    <el-space wrap>
                        <el-button type="primary" color="#626aef" plain @click="item.click(codeEditor)" v-for="item in lineButtons">{{item.name}}</el-button>
                    </el-space>
                </el-collapse-item>
                <el-collapse-item :title="t('dataDisplayDlg.collapsePolygon')" name="polygon">
                <el-space wrap>
                        <el-button type="success" plain @click="item.click(codeEditor)" v-for="item in polygonButtons">{{item.name}}</el-button>
                    </el-space>
                </el-collapse-item>
                <el-collapse-item :title="t('dataDisplayDlg.collapseOther')" name="collection">
                    <el-space wrap>
                        <el-button type="primary" color="#C44800" plain @click="item.click(codeEditor)" v-for="item in collButtons">{{item.name}}</el-button>
                    </el-space>
                </el-collapse-item>
            </el-collapse>
        </el-scrollbar>
         <div>
            <el-checkbox v-model="isDrawLinePoint" :label="t('dataDisplayDlg.checkboxDrawLinePoint')"></el-checkbox>
            <el-checkbox v-model="isClosedLine" :label="t('dataDisplayDlg.checkboxClosedLine')"></el-checkbox>
        </div>
        </div>
    </div>
    
     <div class="code-col">
        <div>{{ t('dataDisplayDlg.codeHint') }}</div>
        <monaco-editor class="editor-content-code" :value="codeValue" language="javascript"  ref="codeEditor"></monaco-editor>
        <el-space wrap class="btngroup">
            <el-button type="success" plain @click="runCode()">{{ t('dataDisplayDlg.preview') }}</el-button>
            <el-button type="info" plain @click="close()">{{ t('dataDisplayDlg.close') }}</el-button>
            <el-button type="primary" plain @click="save()">{{ t('dataDisplayDlg.saveDataAndCode') }}</el-button>
            <el-dropdown @command="(id: string)=>load(id)">
                <el-button type="primary" plain >{{ t('dataDisplayDlg.load') }}</el-button>
                <template #dropdown>
                    <el-dropdown-menu>
                        <el-dropdown-item :command="item.id" v-for="item in mapSaveDisplayIds">{{item.name}}</el-dropdown-item>
                    </el-dropdown-menu>
                </template>
            </el-dropdown>

            
            <el-button type="primary" plain :icon="Help" onclick="window.open('https://vjmap.com/guide/typescript.html','_blank')">{{ t('dataDisplayDlg.apiDoc') }}</el-button>
        </el-space>
    </div>
</div>
</template>


<script setup lang="ts">
import vjmap, { Map } from 'vjmap'
import { ref, computed, reactive } from 'vue'
import { useI18n } from 'vue-i18n'
import { i18n } from '~/i18n'
import MonacoEditor from '~/components/MonacoEditor.vue'
import { useData } from '~/lib/dataDisplay/dataBtnGroup'
import { usePoints } from '~/lib/dataDisplay/draw/points'
import { useLines } from '~/lib/dataDisplay/draw/lines'
import { usePolygons } from '~/lib/dataDisplay/draw/polygons'
import { useCollections } from '~/lib/dataDisplay/draw/collections'
import { emitter, getInput, showError } from '~/utils/ui'
import { doAction } from '~/lib/mapAction'
import { ElMessage } from 'element-plus'
import {
  Help,
} from '@element-plus/icons-vue'
import { useAppStore } from '~/store/app';

const { t } = useI18n()
const isDrawLinePoint = ref(false)
const isClosedLine = ref(false)
const selectionMode = ref('rect')
const btnCtx = reactive({
    selectionMode
 })
const props = defineProps({
    dialogify: {
        type: Object,
        required: false,
        default: () => ({
            width: '1200px',
            title: i18n.global.t('dataDisplayDlg.title')
        })
    },
    map: {
        type: Object,
        required: true
    },
    dataValue: {
        type: String,
        required: false,
        default: ''
    },
    codeValue: {
        type: String,
        required: false,
        default: ''
    }
})
let dataEditor = ref(null);
let codeEditor = ref(null);
const app = useAppStore();
const map = props.map as Map;

const activeNames = ref(['point', 'linestring', 'polygon', 'collection'])
const emit = defineEmits(['confirm', 'cancel'])

const { dataButtons } = useData();
const { pointButtons } = usePoints();
const { lineButtons } = useLines();
const { polygonButtons } = usePolygons();
const { collButtons } = useCollections();

const close = () => {
    emit('confirm', 'ok')
}

const convertArrayToGeoJson = (value: Array<[number, number]>) => {
    let colls: any = {
        type: "FeatureCollection",
        features: []
    }
    // 点
    for(let i = 0; i < value.length; i++) {
        let item = value[i];
        if (Array.isArray(item) && item.length == 2 && typeof(item)[0] == 'number') {
            // 数组项格式为[x,y]，则为点
            colls.features.push({
                "type": "Feature",
                "id": i + 1,
                "properties": {
                    "index": i + 1
                },
                "geometry": {
                    "type": "Point",
                    "coordinates": item
                }
            })
        } else if (Array.isArray(item) && Array.isArray(item[0]) && typeof(item[0][0]) == 'number') {
            // 数组项格式为[[x1,y1], [x2,y2],...]，则为线
            colls.features.push({
                "type": "Feature",
                "id": i + 1,
                "properties": {
                    "index": i + 1
                },
                "geometry": {
                    "type": "LineString",
                    "coordinates": value[i]
                }
            })
        } else if (Array.isArray(item) && Array.isArray(item[0]) && Array.isArray(item[0][0]) && typeof(item[0][0][0]) == 'number') {
            // 数组项格式为[[[x1,y1], [x2,y2],...]]，则为多边形
            colls.features.push({
                "type": "Feature",
                "id": i + 1,
                "properties": {
                    "index": i + 1
                },
                "geometry": {
                    "type": "Polygon",
                    "coordinates": value[i]
                }
            })
        }
    }
    return colls
}
const runCode = async () => {
    let dataEditorValue = (dataEditor.value as any).getValue();
    let featureCollection = JSON.parse(dataEditorValue);
    let codeEditorValue = (codeEditor.value as any).getValue();
    if (codeEditorValue == "") {
        showError(i18n.global.t('dataDisplayDlg.codeEmpty'))
        return;
    }
    // 通过新的方法创建异步函数
    const AsyncFunction = Object.getPrototypeOf(async function(){}).constructor;
    // 使用
    const asyncFunc = new AsyncFunction("vjmap", 'map', 'featureCollection', 'isDrawLinePoint', 'isClosedLine', codeEditorValue);
    try {
      // 如果是数组，则统一为geojson
      if (Array.isArray(featureCollection)) {
        featureCollection = convertArrayToGeoJson(featureCollection)
      }
      let funCb = await asyncFunc(vjmap, map, featureCollection, isDrawLinePoint.value, isClosedLine.value);
      let { sel } = await doAction();
      let cnt = 0;
        if (typeof funCb == 'object' && Array.isArray(funCb.param)) {
            cnt = funCb.param.length;
        }
        if (sel == 'cancel') {
            // 调用取消的代码
            if (typeof funCb == 'object' && funCb.remove) {
                funCb.remove(funCb.param);
            }
            ElMessage({
                message: i18n.global.t('dataDisplayDlg.removedSuccess') + (cnt ? ' ' + i18n.global.t('dataDisplayDlg.countSuffix', { count: cnt }) : ''),
                type: 'warning',
            })
        }
        else if (sel == 'ok') {
            ElMessage({
                message: i18n.global.t('dataDisplayDlg.addedSuccess') + (cnt ? ' ' + i18n.global.t('dataDisplayDlg.countSuffix', { count: cnt }) : ''),
                type: 'success',
            })
        }
    } catch (err: any) {
      showError(err?.message as string)  
    }
}

const save = async () => {
    try {
        let dataEditorValue = (dataEditor.value as any).getValue();
        let codeEditorValue = (codeEditor.value as any).getValue();
        if (codeEditorValue == "" && dataEditorValue == "") {
            showError(i18n.global.t('dataDisplayDlg.dataCodeEmpty'))
            return;
        }
        let svc = map.getService();
        let mapid = svc.currentMapParam()?.mapid;
        if (!mapid) return;

		let name = await getInput(i18n.global.t('dataDisplayDlg.saveTitle'), i18n.global.t('dataDisplayDlg.savePrompt')) as string;
		let id = name; //vjmap.RandomID();
        app.addDataDisplayIdName(mapid, id, name);
        let key = `vj_data_code_${mapid}_${id}${svc.getCurWorkspaceName()}`;
        let data = {
            data: dataEditorValue,
            code: codeEditorValue
        }
        localStorage.setItem(key, JSON.stringify(data));
        ElMessage({
            message: i18n.global.t('dataDisplayDlg.savedSuccess') + ' ' + name,
            type: 'success',
        })
	} catch (error) {
		
	}
}

const mapSaveDisplayIds = computed(() => {
    let mapid = map.getService().currentMapParam()?.mapid || '';
    return app.getDataDisplayIdName(mapid)
})

const load = (id: string) => {
    let mapid = map.getService().currentMapParam()?.mapid;
    if (!mapid) return;
    let key = `vj_data_code_${mapid}_${id}`;
    let data = localStorage.getItem(key) as any;
    try {
        data = JSON.parse(data);
        if (data.code) {
            // @ts-ignore
            codeEditor.value.setValue(data.code)
        }
         if (data.data) {
            // @ts-ignore
            dataEditor.value.setValue(data.data)
        }
    } catch (error) {
        
    }
}
</script>

<style lang="scss" scoped>
.wrapper {
    display: flex;
    flex-direction: row;
    padding: 3px;
    width: 100%;
    max-width: 100%;
    min-width: 0;
    overflow: hidden;
    box-sizing: border-box;

    .editor-col {
        display: flex;
        flex-direction: column;
        flex: 0 0 450px;
        min-width: 0;
        overflow: hidden;
    }

    .drawtool {
        display: flex;
        flex-direction: column;
        flex: 0 0 300px;
        width: 300px;
        max-width: 300px;
        min-width: 0;
        overflow: hidden;
    }
    .drawtool-inner {
        width: 300px;
        max-width: 300px;
        min-width: 0;
        overflow: hidden;
        display: flex;
        flex-direction: column;
    }
    .collapse {
        height: 400px;
        padding: 3px;
        margin: 3px;
        min-height: 0;
        width: 100%;
        max-width: 100%;
    }
    .collapse :deep(.el-scrollbar__wrap) {
        overflow-x: auto;
    }
    .collapse :deep(.el-scrollbar__view) {
        width: 100%;
        max-width: 100%;
        min-width: 0;
    }
    .collapse :deep(.el-collapse-item__wrap) {
        overflow-x: auto;
        max-width: 100%;
    }
    .collapse :deep(.el-collapse-item__content) {
        max-width: 100%;
    }
    .collapse :deep(.el-space) {
        display: flex;
        flex-wrap: wrap;
        width: 100%;
        max-width: 100%;
    }

    .code-col {
        display: flex;
        flex-direction: column;
        flex: 1 1 0;
        min-width: 0;
        overflow: hidden;
    }

    .btngroup {
        margin-top: 6px;
    }

    .editor-content-data {
        width: 100%;
        max-width: 450px;
        height: 380px;
        padding: 2px;
    }

    .editor-content-code {
        width: 100%;
        max-width: 100%;
        height: 420px;
        padding: 2px;
    }

}
</style>
