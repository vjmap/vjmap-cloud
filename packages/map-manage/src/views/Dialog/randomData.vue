<template>
    <el-form ref="formRef" :model="form" label-width="200px">
        <el-form-item :label="t('randomData.bounds')">
            <el-input v-model="form.bounds"></el-input>
        </el-form-item>
       
       <el-form-item :label="t('randomData.pointCount')">
            <el-input v-model="form.pointCount"></el-input>
        </el-form-item>

        <el-form-item :label="t('randomData.maxLineCount')">
            <el-input v-model="form.maxLineCount"></el-input>
        </el-form-item>

        <el-form-item :label="t('randomData.maxPointCount')">
            <el-input v-model="form.maxPointCount"></el-input>
        </el-form-item>

        <el-form-item :label="t('randomData.maxPolygonCount')">
            <el-input v-model="form.maxPolygonCount"></el-input>
        </el-form-item>

        <el-form-item :label="t('randomData.maxPolygonPointCount')">
            <el-input v-model="form.maxPolygonPointCount"></el-input>
        </el-form-item>

        <el-switch
            v-model="form.jsonFormat"
            :active-text="t('randomData.jsonFormat')"
            :inactive-text="t('randomData.arrayFormat')"
        />

        <el-form-item>
            <el-button type="primary" @click="confirm">{{ t('randomData.confirm') }}</el-button>
            <el-button  @click="close">{{ t('randomData.cancel') }}</el-button>
        </el-form-item>
    </el-form>
</template>


<script setup lang="ts">
import { reactive, toRaw } from 'vue'
import { useI18n } from 'vue-i18n'
import { i18n } from '~/i18n'

const { t } = useI18n()
const props = defineProps({
    dialogify: {
        type: Object,
        required: false,
        default: () => ({
            width: '400px',
            title: i18n.global.t('randomData.title')
        })
    },
    bounds: {
        type: String,
        required: false,
        default: '',
    }
})

const emit = defineEmits(['confirm', 'cancel'])

const form = reactive({
    bounds: props.bounds,
    pointCount: '30',
    maxLineCount: '20',
    maxPointCount: '5',
    maxPolygonCount: '20',
    maxPolygonPointCount: '5',
    jsonFormat: true
})

const close = () => {
    emit('cancel', null)
}

const confirm = () => {
    emit('confirm', toRaw(form) )
}

</script>

