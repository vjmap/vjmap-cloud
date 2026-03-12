<template>
    <div>
        <monaco-editor ref="dataEditor" :style="{height: '400px'}" :value="json"></monaco-editor>
        <div v-if="showFooterButton" style="text-align: right; margin-top: 10px;">
            <el-button @click="close">{{ t('common.cancel') }}</el-button>
            <el-button type="primary" @click="confirm">{{ t('common.confirm') }}</el-button>
        </div>
      
    </div>
</template>


<script setup lang="ts">
import { ElButton } from 'element-plus'
import { ref, defineProps, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { i18n } from '~/i18n';
import MonacoEditor from '~/components/MonacoEditor.vue'

const { t } = useI18n();
const props = defineProps({
    dialogify: {
        type: Object,
        required: false,
        default: () => ({
            width: '700px',
            title: i18n.global.t('jsonView.title')
        })
    },
    json: {
        type: String,
        required: false,
        default: ''
    },
    showFooterButton: {
        type: Boolean,
        required: false,
        default: false
    }
})
let dataEditor = ref(null);
const emit = defineEmits(['confirm', 'cancel'])

const confirm = () => {
    let dataEditorValue = (dataEditor.value as any).getValue();
    emit('confirm', dataEditorValue)
}

const close = () => {
    emit('cancel')
}


</script>

<style lang="scss">
</style>