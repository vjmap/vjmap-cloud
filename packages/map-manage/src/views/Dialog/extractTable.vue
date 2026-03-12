<template>
    <el-form ref="formRef" :model="form" label-width="200px" class="formset" >
        <el-form-item :label="t('extractTable.bounds')">
            <el-tooltip class="item" effect="dark" :content="t('extractTable.boundsTip')" placement="right">
                <el-input v-model="form.bounds"></el-input>
            </el-tooltip>
            
        </el-form-item>
       
        <el-form-item :label="t('extractTable.condition')">
            <el-input v-model="form.condition"></el-input>
        </el-form-item>

        <el-form-item :label="t('extractTable.debugInfo')">
            <el-checkbox-group v-model="form.debugInfo">
                <el-checkbox :label="t('extractTable.debugLines')" value="lines" />
                <el-checkbox :label="t('extractTable.debugFlags')" value="flags" />
                <el-checkbox :label="t('extractTable.debugCells')" value="cells" />
                <el-checkbox :label="t('extractTable.debugRects')" value="rects" />
                <el-checkbox :label="t('extractTable.debugNoresult')" value="noresult" />
                <el-checkbox :label="t('extractTable.debugChildmapRect')" value="childmapRect" />
            </el-checkbox-group>
        </el-form-item>


       
        <el-tag class="ml-2">{{ t('extractTable.errorTip') }}</el-tag>

        <el-form-item :label="t('extractTable.tol')">
            <el-tooltip class="item" effect="dark" :content="t('extractTable.tolTip')" placement="right">
                <el-input v-model="form.tol"></el-input>
            </el-tooltip>
        </el-form-item>


        <el-form-item :label="t('extractTable.digit')">
            <el-tooltip class="item" effect="dark" :content="t('extractTable.digitTip')" placement="right">
                <el-input v-model="form.digit"></el-input>
            </el-tooltip>
        </el-form-item>

        <el-form-item :label="t('extractTable.seachTableMost')">
            <el-tooltip class="item" effect="dark" :content="t('extractTable.seachTableMostTip')" placement="right">
                <el-checkbox v-model="form.seachTableMost">{{ t('extractTable.yes') }}</el-checkbox>
            </el-tooltip>
        </el-form-item>

        <el-form-item :label="t('extractTable.tableEdgeMinPoint')">
            <el-tooltip class="item" effect="dark" :content="t('extractTable.tableEdgeMinPointTip')" placement="right">
                <el-input v-model="form.tableEdgeMinPoint"></el-input>
            </el-tooltip>
        </el-form-item>


        <el-form-item :label="t('extractTable.tableTextMinCount')">
            <el-tooltip class="item" effect="dark" :content="t('extractTable.tableTextMinCountTip')" placement="right">
                <el-input v-model="form.tableTextMinCount"></el-input>
            </el-tooltip>
        </el-form-item>

        <el-form-item :label="t('extractTable.cellEmptyRatio')">
            <el-tooltip class="item" effect="dark" :content="t('extractTable.cellEmptyRatioTip')" placement="right">
                <el-input v-model="form.cellEmptyRatio"></el-input>
            </el-tooltip>
        </el-form-item>
        
        <el-form-item :label="t('extractTable.unLinkLineRatio')">
            <el-tooltip class="item" effect="dark" :content="t('extractTable.unLinkLineRatioTip')" placement="right">
                <el-input v-model="form.unLinkLineRatio"></el-input>
            </el-tooltip>
        </el-form-item>
        

        <el-form-item :label="t('extractTable.cellMaxArea')">
            <el-tooltip class="item" effect="dark" :content="t('extractTable.cellMaxAreaTip')" placement="right">
                <el-input v-model="form.cellMaxArea"></el-input>
            </el-tooltip>
        </el-form-item>

        <el-form-item :label="t('extractTable.tableMaxCellCount')">
            <el-tooltip class="item" effect="dark" :content="t('extractTable.tableMaxCellCountTip')" placement="right">
                <el-input v-model="form.tableMaxCellCount"></el-input>
            </el-tooltip>
        </el-form-item>

        <el-form-item :label="t('extractTable.noHvLineSegCount')">
            <el-tooltip class="item" effect="dark" :content="t('extractTable.noHvLineSegCountTip')" placement="right">
                <el-input v-model="form.noHvLineSegCount"></el-input>
            </el-tooltip>
        </el-form-item>
        <el-form-item>
            <el-button type="primary" @click="confirm">{{ t('extractTable.confirm') }}</el-button>
            <el-button  @click="close">{{ t('extractTable.cancel') }}</el-button>
        </el-form-item>
    </el-form>
</template>


<script setup lang="ts">
import { onMounted, reactive, toRaw } from 'vue'
import { useI18n } from 'vue-i18n'
import { i18n } from '~/i18n'
import { useAppStore } from '~/store/app'
const app = useAppStore();
const { t } = useI18n();

const props = defineProps({
    dialogify: {
        type: Object,
        required: false,
        default: () => ({
            width: '500px',
            title: i18n.global.t('extractTable.title')
        })
    },
    bounds: {
        type: String,
        required: false,
        default: '',
    },
})

const emit = defineEmits(['confirm', 'cancel'])

// @ts-ignore
let cfg = app.tempConfig['extractTableDlg'] || {};
// 保存配置，下次打开时还会有，要不又得重新输入
const saveCfg = ()=> {
    // 保存参数，下次打开时再用
    cfg.condition = form.condition;
    cfg.debugInfo = form.debugInfo;
    cfg.digit = form.digit;
    cfg.tol = form.tol;
    cfg.tableEdgeMinPoint = form.tableEdgeMinPoint;
    cfg.tableTextMinCount = form.tableTextMinCount;
    cfg.cellMaxArea = form.cellMaxArea;
    cfg.cellEmptyRatio = form.cellEmptyRatio;
    cfg.unLinkLineRatio = form.unLinkLineRatio;
    cfg.tableMaxCellCount = form.tableMaxCellCount;
    cfg.noHvLineSegCount = form.noHvLineSegCount;
    cfg.seachTableMost = form.seachTableMost;
    // @ts-ignore
    app.tempConfig['extractTableDlg'] = {...app.tempConfig['extractTableDlg'], ...cfg};
}

const form = reactive({
    bounds: cfg.bounds ?? "",
    condition: cfg.condition ?? "",
    debugInfo: cfg.debugInfo ?? [],
    digit: cfg.digit ?? 4,
    tol: cfg.tol ?? 0,
    tableEdgeMinPoint: cfg.tableEdgeMinPoint ?? 12,
    tableTextMinCount: cfg.tableTextMinCount ?? 4,
    cellMaxArea: cfg.cellMaxArea ?? 90,
    cellEmptyRatio: cfg.cellEmptyRatio ?? 90,
    unLinkLineRatio: cfg.unLinkLineRatio ?? 20,
    tableMaxCellCount: cfg.tableMaxCellCount ?? 100000,
    noHvLineSegCount: cfg.noHvLineSegCount ?? 0,
    seachTableMost: cfg.seachTableMost ?? false
})
onMounted(() => {
    form.bounds = props.bounds;
})
const close = () => {
    emit('cancel', null)
}

const confirm = () => {
    saveCfg();
    emit('confirm', {data: toRaw(form)} )
}

</script>

<style >
.formset .el-form-item  {
    margin-bottom: 3px !important;
}

.formset .el-checkbox {
    margin-right: 10px;
}
</style>