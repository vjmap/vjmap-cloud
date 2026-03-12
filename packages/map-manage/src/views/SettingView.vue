<template>
    <el-page-header :title="t('setting.pageTitle')" @back="goBack" />
    <div class="setting-wrapper">
        <el-form
            label-width="200px"
            :model="form"
            ref="ruleFormRef"
            style="width: 600px;"
        >
            <el-form-item :label="t('setting.serviceUrl')">
                 <el-input v-model="form.serviceUrl"></el-input>
             </el-form-item>

             <el-form-item :label="t('setting.serviceToken')">
                 <el-input v-model="form.accessToken"></el-input>
             </el-form-item>

            <el-form-item :label="t('setting.snapLimit')">
                 <el-input v-model="form.snapQueryLimit"></el-input>
             </el-form-item>

             <el-form-item :label="t('setting.navControl')">
                <el-switch v-model="form.showNavigationControl"></el-switch>
             </el-form-item>

              <el-form-item :label="t('setting.mouseControl')">
                <el-switch v-model="form.showMousePositionControl"></el-switch>
             </el-form-item>

              <el-form-item :label="t('setting.exportControl')">
                <el-switch v-model="form.showMapExportControl"></el-switch>
             </el-form-item>

              <el-form-item :label="t('setting.miniMapControl')">
                <el-switch v-model="form.showMiniMapControl"></el-switch>
             </el-form-item>

                <el-form-item :label="t('setting.contextMenu')">
                    <el-switch v-model="form.showMapContextMenu"></el-switch>
                </el-form-item>

                <el-form-item :label="t('setting.aiChatBtn')">
                    <el-switch v-model="form.showAiChatButton"></el-switch>
                </el-form-item>

             <el-form-item :label="t('setting.accessKey')">
                 <el-input v-model="form.accessKey"  type="password"  show-password></el-input>
             </el-form-item>

            <el-form-item>
                <el-button type="primary" @click="submitForm(ruleFormRef)">{{ t('common.confirm') }}</el-button>
                <el-button @click="goBack">{{ t('common.cancel') }}</el-button>
            </el-form-item>
        </el-form>
    </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import { defaultAccessToken, defaultServiceUrl, useAppStore } from '~/store/app'
import { useLocalePath } from '~/composables/useLocalePath'
import { useI18n } from 'vue-i18n'
import { onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus'

const { t } = useI18n();
const ruleFormRef = ref();

const app = useAppStore();
const router = useRouter();
const { localePath } = useLocalePath();

const goBack = () => {
    router.push(localePath('/'))
}

const form = reactive({
    serviceUrl: app.serviceUrl,
    accessToken: app.accessToken,
    snapQueryLimit: app.snapQueryLimit,
    showNavigationControl: app.showNavigationControl,
    showMousePositionControl: app.showMousePositionControl,
    showMapExportControl: app.showMapExportControl,
    showMiniMapControl: app.showMiniMapControl,
    showMapContextMenu: app.showMapContextMenu,
    showAiChatButton: app.showAiChatButton,
    accessKey: app.accessKey
})

const submitForm = (formEl: any) => {
    if (!formEl) return
    if (form.serviceUrl && form.accessToken) {
        app.serviceUrl = form.serviceUrl;
        app.accessToken = form.accessToken;
    } else {
        app.serviceUrl = defaultServiceUrl;
        app.accessToken = defaultAccessToken;
    }
    app.snapQueryLimit = form.snapQueryLimit;
    app.showNavigationControl = form.showNavigationControl;
    app.showMousePositionControl = form.showMousePositionControl;
    app.showMapExportControl = form.showMapExportControl;
    app.showMiniMapControl = form.showMiniMapControl;
    app.showMapContextMenu = form.showMapContextMenu;
    app.showAiChatButton = form.showAiChatButton;
    app.accessKey = form.accessKey;
    app.getMapInfos();
    ElMessage({
        message: t('common.settingSuccess'),
        type: 'success',
    })
}

onMounted(async () => {
    await app.getServerConfig();
});
</script>

<style scoped>
.setting-wrapper {
    height: 600px;
    display: flex;
    justify-content: center;
    align-items: top;
    padding-top: 10px;
    padding-left: 100px;
}
</style>
