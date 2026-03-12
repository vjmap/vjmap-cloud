<template>
    <el-form ref="formRef" :model="form" label-width="100px">
        <el-form-item :label="t('mapSliceSetting.mapName')">
            <el-input v-model="form.mapid"></el-input>
        </el-form-item>

        <el-form-item :label="t('mapSliceSetting.version')">
            <el-input v-model="form.version"></el-input>
        </el-form-item>

        <el-form-item :label="t('mapSliceSetting.styleLayer')">
            <el-input v-model="form.layer"></el-input>
        </el-form-item>

        <el-form-item :label="t('mapSliceSetting.cacheLevel')">
            <el-input v-model="form.zoom"></el-input>
        </el-form-item>
       
       <el-form-item :label="t('mapSliceSetting.tileStyle')">
             <el-radio-group v-model="form.ismvt">
                <el-radio :value="0">{{ t('mapSliceSetting.raster') }}</el-radio>
                <el-radio :value="1">{{ t('mapSliceSetting.vector') }}</el-radio>
            </el-radio-group>
        </el-form-item>

        <el-form-item :label="t('mapSliceSetting.busyWaitMs')">
            <el-input v-model="form.busyBatchSleepMs"></el-input>
        </el-form-item>

       <el-form-item :label="t('mapSliceSetting.cancelAllSlice')">
             <el-switch v-model="form.isAllCancel" />
        </el-form-item>

         <el-form-item>
            <el-button type="primary" @click="confirm">{{ t('mapSliceSetting.confirm') }}</el-button>
            <el-button  @click="close">{{ t('mapSliceSetting.cancel') }}</el-button>
        </el-form-item>
    </el-form>

    
</template>


<script setup lang="ts">
import { reactive, toRaw } from 'vue'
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
            width: '260px',
            title: i18n.global.t('mapSliceSetting.title')
        })
    },
    mapid: {
        type: String,
        required: false,
        default: '',
    },
    version: {
        type: String,
        required: false,
        default: '',
    },
    layer: {
        type: String,
        required: false,
        default: '',
    },
    ismvt: {
        type: Number,
        required: false,
        default: 0,
    }
})

const emit = defineEmits(['confirm', 'cancel'])

const form = reactive({
    mapid: props.mapid,
    version: props.version,
    layer: props.layer,
    busyBatchSleepMs: 100,
    zoom: 8,
    ismvt: props.ismvt,
    isAllCancel: false
})

const close = () => {
    emit('cancel', null)
}



const confirm = () => {
    emit('confirm', toRaw(form) )
}

</script>

