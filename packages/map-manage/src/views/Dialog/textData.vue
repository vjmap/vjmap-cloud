<template>
    <el-form ref="formRef" :model="form" label-width="200px">
        <el-form-item :label="t('textData.textPlaceholder')">
            <el-input v-model="form.text"></el-input>
        </el-form-item>
       
       <el-form-item :label="t('textData.customSize')">
            <el-switch
                v-model="form.isInputSize"
            />
        </el-form-item>
        

        <el-form-item :label="t('textData.customAngle')">
            <el-switch
                v-model="form.isInputAngle"
            />
        </el-form-item>

        <el-form-item>
            <el-button type="primary" @click="confirm">{{ t('textData.confirm') }}</el-button>
            <el-button  @click="close">{{ t('textData.cancel') }}</el-button>
        </el-form-item>
    </el-form>
</template>


<script setup lang="ts">
import { reactive, toRaw } from 'vue'
import { useI18n } from 'vue-i18n'
import { i18n } from '~/i18n'

const { t } = useI18n();
const props = defineProps({
    dialogify: {
        type: Object,
        required: false,
        default: () => ({
            width: '400px',
            title: i18n.global.t('textData.title')
        })
    }
})

const emit = defineEmits(['confirm', 'cancel'])

const form = reactive({
    text: '',
    isInputSize: true,
    isInputAngle: true
})

const close = () => {
    emit('cancel', null)
}

const confirm = () => {
    emit('confirm', toRaw(form) )
}

</script>

