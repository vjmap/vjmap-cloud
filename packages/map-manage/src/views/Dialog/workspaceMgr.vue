<template>
    <el-form ref="formRef" label-width="100px">
        <el-table
            ref="singleTableRef"
            :data="workspaces"
            highlight-current-row
            style="width: 100%"
            height="350px"
            stripe
            @current-change="handleCurrentChange"
        >
            <el-table-column type="index" width="50" />
            <el-table-column property="name" :label="t('workspaceMgr.name')" width="150" />
            <el-table-column property="alias" :label="t('workspaceMgr.alias')" width="150" />
            <el-table-column property="workDir" :label="t('workspaceMgr.workDir')" width="150" />
            <el-table-column property="isPublic" :label="t('workspaceMgr.isPublic')" width="100" />
            <el-table-column property="disableFullSearch" :label="t('workspaceMgr.disableFullSearch')" width="150" />
        </el-table>
        <el-form-item>
            <el-button type="success" @click="addWorkspace">{{ t('workspaceMgr.add') }}</el-button>
            <el-button type="primary" @click="modifyWorkspace">{{ t('workspaceMgr.modify') }}</el-button>
            <el-button type="danger" @click="deleteWorkspace">{{ t('workspaceMgr.delete') }}</el-button>
        </el-form-item>
    </el-form>
</template>


<script setup lang="ts">
import { toRaw, ref, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { i18n } from '~/i18n'
import { ElMessage, ElTable } from 'element-plus'
import vjmap from 'vjmap';
import { useAppStore } from '~/store/app'
import { dialog } from '~/lib/dialog';
import workspaceForm from './workspaceForm.vue';
import { showConfirm, showError } from '~/utils/ui';

const { t } = useI18n();
const app = useAppStore();
const currentRow = ref()
const singleTableRef = ref<InstanceType<typeof ElTable>>()
const workspaces = ref([])
    
const handleCurrentChange = (val: any | undefined) => {
  currentRow.value = val
}
const props = defineProps({
    dialogify: {
        type: Object,
        required: false,
        default: () => ({
            width: '600px',
            title: i18n.global.t('workspaceMgr.title')
        })
    }
})

onMounted(async () => {
    await listWorkspace();
})

const listWorkspace = async ()=> {
    let svc = new vjmap.Service(app.serviceUrl, app.accessToken);
    let res = await svc.getWorkspaces() || [];
    // 把非公开的工作区过滤了。如果不是root权限的token去获取的话，非公开的工作区名称将返回空
    workspaces.value = res.filter((e: any) => e.name != "");
}

const addWorkspace = async ()=> {
    let data = await dialog({
        is: workspaceForm,
        showBtn: false,
        props: {
            isCreate: true
        }
    })
    if (data.cancel) return; // 取消
    try {
        let svc = new vjmap.Service(app.serviceUrl, app.accessToken);
        let res = await svc.workspaceCreate(data);
        await listWorkspace();
        ElMessage({
            type: 'success',
            message: t('workspaceMgr.success') + JSON.stringify(res),
        })
    } catch (error) {
        showError(t('workspaceMgr.failed'), error)
    }
    
}

const modifyWorkspace = async ()=> {
    let row = currentRow?.value;
    let data = await dialog({
        is: workspaceForm,
        showBtn: false,
        props: {
            isModify: true,
            ...row
        }
    })
    if (data.cancel) return; // 取消
    try {
        let svc = new vjmap.Service(app.serviceUrl, app.accessToken);
        let res = await svc.workspaceModify(data);
        await listWorkspace();
        ElMessage({
            type: 'success',
            message: t('workspaceMgr.success') + JSON.stringify(res),
        })
    } catch (error) {
        showError(t('workspaceMgr.failed'), error)
    }
}

const deleteWorkspace = async ()=> {
    let data = await dialog({
        is: workspaceForm,
        showBtn: false,
        props: {
            isDelete: true
        }
    })
    if (data.cancel) return; // 取消
    try {
        await showConfirm(t('workspaceMgr.confirmDelete', { name: data.name }));
        let svc = new vjmap.Service(app.serviceUrl, app.accessToken);
        let res = await svc.workspaceDelete(data.name);
        await listWorkspace();
        ElMessage({
            type: 'success',
            message: t('workspaceMgr.success') + JSON.stringify(res),
        })
    } catch (error) {
        showError(t('workspaceMgr.failed'), error)
    }
}
</script>

