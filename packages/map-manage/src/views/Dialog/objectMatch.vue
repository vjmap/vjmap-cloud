<template>
    <el-form  :model="form" label-width="80px" size="mini" class="formset">
        <el-form-item :label="t('objectMatch.matchEntity')">
            <el-button type="primary" @click="() => select(false)">{{ t('objectMatch.boxSelectEntity') }}</el-button>
            <el-button type="primary" @click="() => select(true)">{{ t('objectMatch.pointSelectEntity') }}</el-button>
        </el-form-item>
        <el-form-item :label="t('objectMatch.entityId')">
            <el-input v-model="form.objectIds"></el-input>
        </el-form-item>
        <el-form-item :label="t('objectMatch.matchMethod')">
            <el-radio v-model="form.method" value="matchPattern">{{ t('objectMatch.method1') }}</el-radio>
            <el-radio v-model="form.method" value="matchTemplate">{{ t('objectMatch.method2') }}</el-radio>
        </el-form-item>
        <el-form-item :label="t('objectMatch.matchScore')">
            <el-tooltip class="item" effect="dark" :content="t('objectMatch.scoreTip')" placement="right">
                <el-input v-model="form.score"></el-input>
            </el-tooltip>
        </el-form-item>
        <el-form-item :label="t('objectMatch.recordCount')">
            <el-tooltip class="item" effect="dark" :content="t('objectMatch.recordCountTip')" placement="right">
                <el-input v-model="form.maxCount"></el-input>
            </el-tooltip>
        </el-form-item>
        <el-form-item :label="t('objectMatch.allowOverlap')">
            <el-tooltip class="item" effect="dark" :content="t('objectMatch.allowOverlapTip')" placement="right">
                <el-checkbox v-model="form.canOverlap">{{ t('objectMatch.yes') }}</el-checkbox>
            </el-tooltip>
        </el-form-item>
        <el-form-item :label="t('objectMatch.overlapRatio')">
            <el-tooltip class="item" effect="dark" :content="t('objectMatch.overlapRatioTip')" placement="right">
                <el-input v-model="form.maxOverlap"></el-input>
            </el-tooltip>
        </el-form-item>
        <el-form-item :label="t('objectMatch.angleRange')">
            <el-tooltip class="item" effect="dark" :content="t('objectMatch.angleRangeTip')"
                placement="right">
                <el-input v-model="form.toleranceAngle"></el-input>
            </el-tooltip>
        </el-form-item>
        <el-form-item :label="t('objectMatch.styleName')">
            <el-tooltip class="item" effect="dark" :content="t('objectMatch.styleNameTip')" placement="right">
                <el-input v-model="form.layer"></el-input>
            </el-tooltip>
        </el-form-item>
        <el-form-item :label="t('objectMatch.matchLayer')">
            <el-tooltip class="item" effect="dark" :content="t('objectMatch.matchLayerTip')" placement="right">
                <el-input v-model="form.layeron"></el-input>
            </el-tooltip>
        </el-form-item>
        <el-form-item :label="t('objectMatch.matchSize')">
            <el-tooltip class="item" effect="dark" :content="t('objectMatch.matchSizeTip')" placement="right">
                <el-input v-model="form.size"></el-input>
            </el-tooltip>
        </el-form-item>
        <el-form-item size="large">
            <el-button type="success" @click="confirm">{{ t('objectMatch.confirm') }}</el-button>
            <el-button @click="close">{{ t('objectMatch.cancel') }}</el-button>
        </el-form-item>
    </el-form>
</template>


<script setup lang="ts">
import vjmap, { Map } from 'vjmap';
import { onMounted, reactive, toRaw } from 'vue'
import { useI18n } from 'vue-i18n'
import { i18n } from '~/i18n'
import { doAction, changeActionUiStatus } from '~/lib/mapAction'
import vjcommon from "vjcommon"
import { useAppStore } from '~/store/app';
const app = useAppStore();
const { t } = useI18n();
const props = defineProps({
    dialogify: {
        type: Object,
        required: false,
        default: () => ({
            width: '400px',
            title: i18n.global.t('objectMatch.title')
        })
    },
    map: {
        type: Object,
        required: true
    },
})
let svc = props.map.getService();
let curParam = svc.currentMapParam() || {};
// 用地图的mapid和版本号和工作区名称做为key值，把数据保存起来，这里演示只是做数据保存到了localStorage,实际中请保存至后台数据库中
let key = `matchObjectDlg_${curParam.mapid}_${curParam.version}${svc.getCurWorkspaceName()}`;
// @ts-ignore
let cfg = app.tempConfig[key] || {};
const emit = defineEmits(['confirm', 'cancel'])

const form = reactive({
    objectIds: cfg.objectIds ?? '',
    objectBounds: cfg.objectBounds ??'',
    method: cfg.method ?? "matchPattern",
    maxCount: cfg.maxCount ?? 200,
    score: cfg.score ?? 0.6,
    size: cfg.size ?? 10000,
    canOverlap: cfg.canOverlap ?? false,
    maxOverlap: cfg.maxOverlap ?? 0.3,
    toleranceAngle: cfg.toleranceAngle ?? 180,
    layer: cfg.layer ?? "",
    layeron: cfg.layeron ?? ""
})
onMounted(() => {

})

const select = async (isPointSel: boolean) => {
    // 在地图上拾取点
    let result = await doAction(async () => {
        await changeActionUiStatus({
            message: i18n.global.t('objectMatch.selectPrompt'),
            disableButtons: true
        })

        let map = props.map as Map;
        let antPathAnimateLine: any = map.getCustomKeyValue("matchAntPathAnimateLine");
        if (antPathAnimateLine) {
            antPathAnimateLine.remove();
            antPathAnimateLine = null;
            map.setCustomKeyValue("matchAntPathAnimateLine", null);
        }

        let param: any = {};
        let res = await vjcommon.selectFeatures(map, true, isPointSel, isPointSel, true);
        vjcommon.clearHighlight(map);
        if (!res || res.length == 0) return;
        const objectIds = res.map((f: any) => f.properties.objectid);
        const layeron = `(${Array.from(new Set(res.map((f: any) => f.properties.layerindex))).join(",")})`;
        const features = {
            type: "FeatureCollection",
            features: res
        }
        let data = map.fromLngLat(features);
        let bounds = vjcommon.getGeoJsonBounds(data).scale(1.01); // 稍放大点
        param.objectIds = objectIds.join("||");
        param.objectBounds = `[${bounds.toString()}]`;
        param.layeron = layeron;

        await changeActionUiStatus({
            message: "",
            disableButtons: false
        });

        return param
    })
    if (result.sel == "ok" && result.result) {
        form.objectIds = result.result.objectIds;
        form.objectBounds = result.result.objectBounds;
        form.layeron = result.result.layeron;
    }
}
const close = () => {
    emit('cancel', null)
}

const confirm = () => {
    // @ts-ignore
    app.tempConfig[key] = toRaw(form) // 配置临时保存起来。下次打开，不用再输入了
    emit('confirm', toRaw(form) )
}

</script>

<style >
.formset .el-form-item  {
    margin-bottom: 3px !important;
}
</style>