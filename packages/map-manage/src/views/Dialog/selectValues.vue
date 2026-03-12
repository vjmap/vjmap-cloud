<template>
    <div class="select-values-dialog">
        <div class="input-section">
            <el-input v-model="selectedValue" :placeholder="t('selectValues.placeholder')" />
        </div>
        <div class="values-list">
            <el-scrollbar height="200px">
                <div 
                    v-for="(item, index) in values" 
                    :key="index"
                    class="value-item"
                    :class="{ 'selected': item === selectedValue }"
                    @click="selectValue(item)"
                >
                    {{ item }}
                </div>
            </el-scrollbar>
        </div>
        <div class="action-buttons">
            <el-button type="primary" @click="handleConfirm">{{ t('selectValues.confirm') }}</el-button>
            <el-button @click="handleCancel">{{ t('selectValues.cancel') }}</el-button>
        </div>
    </div>
</template>


<script setup lang="ts">
import { ElInput, ElButton, ElScrollbar } from 'element-plus'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const props = defineProps({
    dialogify: {
        type: Object,
        required: true
    },
    values: {
        type: Array<string>,
        required: true,
        default: [],
    },
    value: {
        type: String,
        required: true,
        default: '',
    },
})

const emit = defineEmits(['confirm', 'cancel'])

const selectedValue = ref(props.value)

const selectValue = (value: string) => {
    selectedValue.value = value
}

const handleConfirm = () => {
    emit('confirm', {
        value: selectedValue.value,
        cancel: false
    })
}

const handleCancel = () => {
    emit('cancel')
}
</script>

<style scoped>
.select-values-dialog {
    padding: 10px;
}

.input-section {
    margin-bottom: 15px;
}

.values-list {
    margin-bottom: 15px;
}

.value-item {
    padding: 8px 12px;
    cursor: pointer;
    border-radius: 4px;
    margin-bottom: 4px;
}

.value-item:hover {
    background-color: #f5f7fa;
}

.value-item.selected {
    background-color: #ecf5ff;
    color: #409eff;
}

.action-buttons {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
}
</style>

