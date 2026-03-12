<template>
    <el-form ref="formRef" label-width="100px">
        <el-table
            ref="singleTableRef"
            :data="layouts"
            highlight-current-row
            style="width: 100%"
            height="220px"
            @current-change="handleCurrentChange"
        >
            <el-table-column type="index" width="50" />
            <el-table-column property="layout" :label="t('mapLayouts.layoutName')" width="180" />
        </el-table>

         <el-form-item>
            <el-button type="success" @click="exportLayout">{{ t('mapLayouts.exportAsNew') }}</el-button>
            <el-button type="primary" @click="confirm">{{ t('mapLayouts.confirm') }}</el-button>
            <el-button  @click="close">{{ t('mapLayouts.cancel') }}</el-button>
        </el-form-item>
    </el-form>

    
</template>


<script setup lang="ts">
import { toRaw, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { i18n } from '~/i18n'
import { ElTable } from 'element-plus'

const { t } = useI18n();
const currentRow = ref()
const singleTableRef = ref<InstanceType<typeof ElTable>>()
    
const handleCurrentChange = (val: any | undefined) => {
  currentRow.value = val
}
const props = defineProps({
    dialogify: {
        type: Object,
        required: false,
        default: () => ({
            width: '450px',
            title: i18n.global.t('mapLayouts.title')
        })
    },
    layouts: {
        type: Array,
        required: true,
        default: [],
    }
})

const emit = defineEmits(['confirm', 'cancel'])


const close = () => {
    emit('cancel', null)
}


const exportLayout = () => {
    let layoutIndex = props.layouts.findIndex((o: any) => o.layout == currentRow.value.layout)
    emit('confirm', {
        isExportLayout: true,
        layoutIndex
    })
}


const confirm = () => {
    let layoutIndex = props.layouts.findIndex((o: any) => o.layout == currentRow.value.layout)
    emit('confirm', layoutIndex)
}

</script>

