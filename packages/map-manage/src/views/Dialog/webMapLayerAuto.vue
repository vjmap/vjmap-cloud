<template>
    <el-form ref="formRef" :model="form" label-width="180px">
        <el-form-item :label="t('webMapLayerAuto.xFirstTwo')">
            <el-input v-model="form.xFirstTwo"></el-input>
            <a :href="getHref()"
                target="_blank"
            >
                {{ t('webMapLayerAuto.getEpsgLink') }}
            </a>
        </el-form-item>
        <br/>
        <br/>
       <el-form-item :label="t('webMapLayerAuto.mapCrs')">
             <el-radio-group v-model="form.crs">
                <el-radio :value="54">{{ t('webMapLayerAuto.beijing54') }}</el-radio>
                <el-radio :value="80">{{ t('webMapLayerAuto.xian80') }}</el-radio>
                <el-radio :value="2000">{{ t('webMapLayerAuto.china2000') }}</el-radio>
            </el-radio-group>
        </el-form-item>
        

       <el-form-item :label="t('webMapLayerAuto.webMap')">
             <el-radio-group v-model="form.webmaptype">
                <el-radio :value="0">{{ t('webMapLayerAuto.noOverlay') }}</el-radio>
                <el-radio :value="1">{{ t('webMapLayerAuto.amapRoad') }}</el-radio>
                <el-radio :value="2">{{ t('webMapLayerAuto.amapSatellite') }}</el-radio>
                <el-radio :value="3">{{ t('webMapLayerAuto.tdtRoad') }}</el-radio>
                <el-radio :value="4">{{ t('webMapLayerAuto.tdtSatellite') }}</el-radio>
            </el-radio-group>
        </el-form-item>

        <el-form-item :label="t('webMapLayerAuto.fullZoomLevel')">
            <el-input v-model="form.fullZoomLevel"></el-input>
        </el-form-item>

         <el-form-item>
            <el-button type="primary" @click="confirm">{{ t('webMapLayerAuto.confirm') }}</el-button>
            <el-button  @click="close">{{ t('webMapLayerAuto.cancel') }}</el-button>
        </el-form-item>
    </el-form>

    
</template>


<script setup lang="ts">
import { reactive, toRaw } from 'vue'
import { useI18n } from 'vue-i18n'
import { i18n } from '~/i18n'
import { useAppStore } from '~/store/app'
const app = useAppStore();
const { t, locale } = useI18n();

const props = defineProps({
    dialogify: {
        type: Object,
        required: false,
        default: () => ({
            width: '420px',
            title: i18n.global.t('webMapLayerAuto.title')
        })
    },
    xFirstTwo: {
        type: String,
        required: false,
        default: '',
    },
    crs: {
        type: Number,
        required: false,
        default: 0,
    }
})

const emit = defineEmits(['confirm', 'cancel'])

// @ts-ignore
let cfg = app.tempConfig['webAutoDlg'] || {};
// 保存配置，下次打开时还会有，要不又得重新输入
const saveCfg = ()=> {
    // 保存参数，下次打开时再用
    cfg.xFirstTwo = form.xFirstTwo;
    cfg.crs = form.crs;
    cfg.webmaptype = form.webmaptype;
    cfg.fullZoomLevel = form.fullZoomLevel;
    // @ts-ignore
    app.tempConfig['webAutoDlg'] = {...app.tempConfig['webAutoDlg'], ...cfg};
}

const form = reactive({
    xFirstTwo: props.xFirstTwo == "" ? (cfg.xFirstTwo ?? "") : props.xFirstTwo,
    crs: props.crs || ( cfg.crs ?? 2000),
    webmaptype: cfg.webmaptype ?? 1,
    fullZoomLevel: cfg.fullZoomLevel ?? 0
})

const close = () => {
    emit('cancel', null)
}



const confirm = () => {
    saveCfg();
    emit('confirm', toRaw(form) )
}

const getHref = () => {
   let href = window.location.origin + window.location.pathname;
   if (href.indexOf("cloud") >= 0) {
      href = href.replace("app/cloud", "demo");
      href = href.replace("cloud", "demo");
   } else {
      href = "https://vjmap.com/demo/";
   }
   href += "#/demo/map/web/03webzgetepsg"
   if (locale.value === 'en') {
      href += '?lang=en';
   }
   return href;
}

</script>

