<template>
<div class="headerWarpper">
  <!-- 自定义面包屑 -->
  <div class="custom-breadcrumb">
    <router-link :to="localePath('/')" class="breadcrumb-item">{{ t('common.productName') + t('common.appName') }}</router-link>
    <span v-if="app.curMapId"  class="breadcrumb-separator">/</span>
    <el-tooltip v-if="app.curMapId" :content="app.curMapId + app.getVerInfo(' / ') + (app.curWorkspace ? `  [${t('common.workspace')}: ${app.getWorkSpaceShowName()}]` : '')" placement="bottom">
      <span class="breadcrumb-item ellipsis">
        {{app.curMapId + app.getVerInfo(' / ') + (app.curWorkspace ? `  [${t('common.workspace')}: ${app.getWorkSpaceShowName()}]` : "")}}
      </span>
    </el-tooltip>
  </div>
  <div class="headercontent">
     <el-row class="el-menu-bar">
      <el-button v-if="app.showVisualHelpButton" color="#3580BB" style="color: white" @click="gotoWebCAD">{{ t('common.productName') }}{{ t('header.webCADPlatform') }}</el-button>
      <el-button v-if="app.showVisualHelpButton" color="#238E96" style="color: white" @click="gotoVisual">{{ t('common.productName') }}{{ t('header.visualPlatform') }}</el-button>
      <el-button v-if="app.showVisualHelpButton" color="#626aef" style="color: white" @click="contractDownload">{{ t('header.downloadSource') }}</el-button>
      <el-button v-if="app.showVisualHelpButton" type="primary" :icon="Help"  @click="gotoHelpDoc">{{ t('header.helpDoc') }}</el-button>
      <el-button type="success" :icon="Setting"  @click="router.push(localePath('/setting'))">{{ t('common.settings') }}</el-button>
      <el-dropdown trigger="click" @command="switchLocale" class="lang-dropdown">
        <el-button type="default" class="lang-trigger" :aria-label="t('header.selectLanguage')">
          <svg xmlns="http://www.w3.org/2000/svg" class="i18n-icon" viewBox="0 0 1024 1024" fill="currentColor" aria-label="i18n icon" style="width: 1rem; height: 1rem; vertical-align: middle;">
            <path d="M379.392 460.8 494.08 575.488l-42.496 102.4L307.2 532.48 138.24 701.44l-71.68-72.704L234.496 460.8l-45.056-45.056c-27.136-27.136-51.2-66.56-66.56-108.544h112.64c7.68 14.336 16.896 27.136 26.112 35.84l45.568 46.08 45.056-45.056C382.976 312.32 409.6 247.808 409.6 204.8H0V102.4h256V0h102.4v102.4h256v102.4H512c0 70.144-37.888 161.28-87.04 210.944L378.88 460.8zM576 870.4 512 1024H409.6l256-614.4H768l256 614.4H921.6l-64-153.6H576zM618.496 768h196.608L716.8 532.48 618.496 768z"></path>
          </svg>
          <el-icon class="arrow-icon"><ArrowDown /></el-icon>
        </el-button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item command="zh" :class="{ 'locale-active': locale === 'zh' }">{{ t('locale.zh') }}</el-dropdown-item>
            <el-dropdown-item command="en" :class="{ 'locale-active': locale === 'en' }">{{ t('locale.en') }}</el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </el-row>
  </div>
</div>
</template>

<script setup lang="ts">
import {
  Help,
  Setting,
  ArrowDown,
} from '@element-plus/icons-vue'
import { useAppStore } from '~/store/app'
import { useRouter } from 'vue-router'
import { useLocalePath } from '~/composables/useLocalePath'
import { useI18n } from 'vue-i18n'
import Contract from '~/views/Dialog/contract.vue'
import { dialog } from '~/lib/dialog';
const app = useAppStore();
const router = useRouter();
const { t } = useI18n();
const { localePath, pathForLocale, locale } = useLocalePath();

const switchLocale = (command: 'zh' | 'en') => {
  router.push(pathForLocale(command));
};

const contractDownload = async () => {
  await dialog({
        is: Contract,
        props: {
            
        },
        showBtn: false,
    })
}

const gotoHelpDoc = () => {
  let href = 'https://vjmap.com/guide/';
  if (locale.value === 'en') {
    href = 'https://vjmap.com/en/guide/';
  }
  window.open(href, '_blank');
}

const gotoVisual = () => {
   let href = window.location.origin + window.location.pathname;
   if (href.indexOf("cloud") >= 0) {
      href = href.replace("cloud", "visual");
   } else {
      href = "https://vjmap.com/app/visual/";
   }
   if (locale.value === 'en') {
      href += '#/?lang=en';
   }
   window.open(href,'_blank')
}

const gotoWebCAD = () => {
  let href = window.location.origin + window.location.pathname;
  if (href.indexOf("cloud") >= 0) {
    href = href.replace("cloud", "webcad");
  } else {
    href = "https://vjmap.com/app/webcad/";
  }
  if (locale.value === 'en') {
    href += '?lang=en';
  }
  window.open(href,'_blank')
}
</script>

<style >
/* 自定义面包屑样式 */
.custom-breadcrumb {
  font-size: 20px;
  line-height: 40px;
  white-space: nowrap;
  overflow: hidden;
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
}

.breadcrumb-item {
  display: inline-block;
  color: #303133;
  text-decoration: none;
}

.breadcrumb-item.ellipsis {
  max-width: 500px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.breadcrumb-separator {
  margin: 0 9px;
  color: #C0C4CC;
}

.headerWarpper {
  display: flex;
  width: 100%;
  flex-flow: row nowrap;
  justify-content: space-between;
  align-items: center;
}
.headercontent {
  line-height: 40px;
  flex-shrink: 0;
  display: flex;
  justify-content: flex-end;
}

.el-menu-bar {
  justify-content: flex-end;
  height: 40px;
  align-items: center;
  flex-wrap: nowrap;
}

.el-menu-bar .el-button {
  white-space: nowrap;
  flex-shrink: 0;
}

.el-header {
  --el-header-height: 40px !important;
}

.lang-dropdown {
  margin-left: 8px;
}

.lang-trigger {
  display: flex;
  align-items: center;
  gap: 4px;
}

.locale-active {
  color: var(--el-color-success);
  font-weight: 500;
}
</style>