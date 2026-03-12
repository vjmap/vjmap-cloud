<template>
    <el-form ref="formRef" :model="form" label-width="200px">
        <el-form-item :label="t('workspaceForm.name')">
            <el-input v-model="form.name"></el-input>
        </el-form-item>
        <el-form-item :label="t('workspaceForm.alias')"  v-if="isModify || isCreate">
            <el-input v-model="form.alias"></el-input>
        </el-form-item>
        <el-form-item :label="t('workspaceForm.workDir')" v-if="isCreate">
            <el-input v-model="form.workDir"></el-input>
        </el-form-item>
        <el-form-item :label="t('workspaceForm.isPublic')" v-if="isModify || isCreate">
            <el-switch v-model="form.isPublic"></el-switch>
        </el-form-item>
        <el-form-item :label="t('workspaceForm.disableFullSearch')" v-if="isModify || isCreate">
            <el-switch v-model="form.disableFullSearch"></el-switch>
        </el-form-item>
       
        <el-form-item>
            <el-button type="primary" @click="confirm">{{ t('workspaceForm.confirm') }}</el-button>
            <el-button  @click="close">{{ t('workspaceForm.cancel') }}</el-button>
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
            title: i18n.global.t('workspaceForm.title')
        })
    },
    isModify: {
        type: Boolean,
        required: false,
        default: false
    },
    isCreate: {
        type: Boolean,
        required: false,
        default: false
    },
    isDelete: {
        type: Boolean,
        required: false,
        default: false
    },
    name: {
        type: String,
        required: false,
        default: ''
    },
    alias: {
        type: String,
        required: false,
        default: ''
    },
    workDir: {
        type: String,
        required: false,
        default: ''
    },
    isPublic: {
        type: Boolean,
        required: false,
        default: true
    },
    disableFullSearch: {
        type: Boolean,
        required: false,
        default: false
    }
})

const emit = defineEmits(['confirm', 'cancel'])

const form = reactive({
    name: props.name,
    alias: props.alias,
    workDir: props.workDir,
    isPublic: props.isPublic,
    disableFullSearch: props.disableFullSearch
})

const close = () => {
    emit('cancel', null)
}

const confirm = () => {
    emit('confirm', toRaw(form) )
}

</script>

