<template>
    <el-form ref="formRef" :model="form" label-width="200px">
        <el-form-item :label="t('imageMapBounds.imageLeft')" >
                    <el-input v-model="form.imageLeft"  :placeholder="t('imageMapBounds.imageLeftPlaceholder')" ></el-input>
        </el-form-item>

        <el-form-item :label="t('imageMapBounds.imageTop')">
            <el-input v-model="form.imageTop"  :placeholder="t('imageMapBounds.imageTopPlaceholder')" ></el-input>
        </el-form-item>

        <el-form-item :label="t('imageMapBounds.imageResolution')">
            <el-input v-model="form.imageResolution"  :placeholder="t('imageMapBounds.imageResolutionPlaceholder')" ></el-input>
        </el-form-item>
        <el-form-item>
            <el-button type="primary" @click="confirm">{{ t('imageMapBounds.confirm') }}</el-button>
            <el-button  @click="close">{{ t('imageMapBounds.cancel') }}</el-button>
        </el-form-item>
    </el-form>
</template>


<script setup lang="ts">
import vjmap from 'vjmap';
import { onMounted, reactive, toRaw } from 'vue'
import { useI18n } from 'vue-i18n'
import { i18n } from '~/i18n'

const { t } = useI18n();
const props = defineProps({
    dialogify: {
        type: Object,
        required: false,
        default: () => ({
            width: '400px',
            title: i18n.global.t('imageMapBounds.title')
        })
    },
    imageLeft: {
        type: Number,
        required: false,
        default: 0,
    },
    imageTop: {
        type: Number,
        required: false,
        default: 0,
    },
    imageResolution: {
        type: Number,
        required: false,
        default: 1,
    },
})

const emit = defineEmits(['confirm', 'cancel'])

const form = reactive({
    imageLeft: props.imageLeft,
    imageTop: props.imageTop,
    imageResolution: props.imageResolution,
})

const close = () => {
    emit('cancel', null)
}

const confirm = () => {
    emit('confirm', toRaw(form) )
}

</script>

