<template>
  <div class="map-card-group">
     <el-row>
      <el-pagination
        v-model:currentPage="currentPage"
        v-model:page-size="pageSize"
        :page-sizes="[5, 10, 30, 50, 100, 200, 500, 600, 800, 1000, 2000, 3000]"
        size="small"
        :background="true"
        layout="sizes, prev, pager, next"
        :total="mapCards.length"
        :hide-on-single-page="false"
        @size-change="handleSizeChange"
        class="rmargin10"
      />
      <el-input
        v-model="searchKey"
        class="w-50 m-2 rmargin10"
        :placeholder="t('mapCard.filterPlaceholder')"
        :suffix-icon="Search"
        clearable
        size="small"
        style="width: 130px;"
      ></el-input>
      <el-radio-group v-model="sortType" class="rmargin10" size="small">
        <el-radio-button value="更新时间">{{ t('mapCard.sortByTime') }}</el-radio-button>
        <el-radio-button value="文件名称">{{ t('mapCard.sortByName') }}</el-radio-button>
      </el-radio-group>
      <el-radio-group v-model="sortOrder" class="rmargin10" size="small">
        <el-radio-button value="正序">{{ t('mapCard.sortAsc') }}</el-radio-button>
        <el-radio-button value="倒序">{{ t('mapCard.sortDesc') }}</el-radio-button>
      </el-radio-group>
      
      {{ t('mapCard.switchWorkspace') }}
      <el-select v-model="curWorkspace" @change="changeWorkspace" allow-create filterable class="m-2 rmargin10" :placeholder="t('mapCard.workspacePlaceholder')" size="small" style="width: 160px;">
        <el-option
          v-for="item in workspaces"
          :key="item.index"
          :label="item.label"
          :value="item.name"
        />
      </el-select>
      <el-button type="success" plain size="small" @click="showWorkspaceMgr()">{{ t('mapCard.workspaceMgr') }}</el-button>
    </el-row>
    <el-row>
      <el-col class="card-col" :xs="12" :sm="9" :md="6" :lg="4" :xl="4" v-for="item in curPageMapCards" :key="item.key">
        <el-card class="card-item" :id="item.mapId" shadow="hover" :body-style="{ padding: '0px', color: '#0000ff' }"
          @mouseenter="() => item.showAiChat = true"
          @mouseleave="() => delete item.showAiChat"
        >
          <router-link :to="localePath(item.url())">
            <div v-if="item.curStatus == 'working'" class="card-imge bg-working">
              <el-icon>
                <loading />
              </el-icon>
              <div>{{ t('mapCard.processing') }}</div>
            </div>
            <div v-else-if="item.curStatus == 'error'" class="card-imge bg-error">
              <el-icon>
                <icon-picture />
              </el-icon>
              <div>{{ item.curErrMsg || t('mapCard.openFailed') }}</div>
            </div>
            <div v-else>
              <el-image :key="[item.key, JSON.stringify(props.options)].join('_')" :src="item.curImgUrl" lazy
                :class="item.passwordProtection ? 'card-image-lock' : 'card-image'">
                <template #error>
                  <div class="card-imge">
                    <el-icon>
                      <icon-picture />
                    </el-icon>
                    <div v-if="item.curErrMsg">
                      {{ item.curErrMsg }}
                    </div>
                  </div>
                </template>
              </el-image>
              <SvgIcon  v-if="item.passwordProtection" name="lock" :width="64" :height="64" color="#880015" class="map-lock"></SvgIcon>
              <el-tooltip v-if="item.mapdependencies" :content="item.getMapdependenciesContent()" raw-content effect="light">
                <el-tag class="co-map-tag" type="success">{{ t('mapCard.coopTag') }}</el-tag>
              </el-tooltip>
              <el-tooltip v-if="item.ismap3d" :content="t('mapCard.map3dTooltip')" raw-content effect="light">
                <el-tag class="co-map-tag" type="success" @click.prevent="() => open3dMap(item, app)">{{ t('mapCard.map3dTag') }}</el-tag>
              </el-tooltip>
              <el-tooltip v-if="item.showAiChat && app.showAiChatButton" :content="`与${app.productName}${t('mapCard.aiChatTooltip')}`" raw-content effect="light">
                 <SvgIcon  name="aichat" :width="32" :height="32"  class="map-aichat" @click.prevent="() => aiChatMap(item)"></SvgIcon>
              </el-tooltip>
            </div>

          </router-link>
          <div class="card-bottom">
            <div class="operation">
              <div class="text-ellipsis width150" :title="item.mapId">{{ t('mapCard.mapName') }}: {{ item.mapId }}</div>
              <el-dropdown :trigger="currentPage == 1 ?'hover' : 'click'" size="small" type="primary" @command="(cmd: string) => mapRunCmd(item, cmd)">
                <el-button type="primary" size="small" plain>{{ t('mapCard.operate') }}</el-button>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item command="update">{{ t('mapCard.opUpdate') }}</el-dropdown-item>
                    <el-dropdown-item command="editInWebCAD">{{ t('mapCard.opEditInWebCAD') }}</el-dropdown-item>
                    <el-dropdown-item command="renameMapId">{{ t('mapCard.opRename') }}</el-dropdown-item>
                    <el-dropdown-item command="delver">{{ t('mapCard.opDelVer') }}</el-dropdown-item>
                    <el-dropdown-item command="delretain3ver" v-if="item.versions.length > 3">{{ t('mapCard.opDelRetain3') }}</el-dropdown-item>
                    <el-dropdown-item command="delmap">{{ t('mapCard.opDelMap') }}</el-dropdown-item>
                    <el-dropdown-item command="clearCache">{{ t('mapCard.opClearCache') }}</el-dropdown-item>
                    <el-dropdown-item command="setPassword" v-if="!item.passwordProtection">{{ t('mapCard.opSetPassword') }}</el-dropdown-item>
                    <el-dropdown-item command="modifyPassword" v-if="item.passwordProtection">{{ t('mapCard.opModifyPassword') }}</el-dropdown-item>
                    <el-dropdown-item command="getAccessKey" v-if="item.passwordProtection">{{ t('mapCard.opGetAccessKey') }}</el-dropdown-item>
                    <el-dropdown-item command="resetAccessKey" v-if="item.passwordProtection">{{ t('mapCard.opResetAccessKey') }}</el-dropdown-item>
                    <el-dropdown-item command="setImageMapBounds" v-if="item.maptype=='image'">{{ t('mapCard.opSetImageBounds') }}</el-dropdown-item>
                    <el-dropdown-item command="sortBySimilarity">{{ t('mapCard.opSortBySimilarity') }}</el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </div>
            <div class="text-ellipsis" :title="item.curUploadname">{{ t('mapCard.fileName') }}: {{ item.curUploadname }}</div>
            <div class="operation">
              <el-tooltip :content="t('mapCard.curVersionTooltip')" placement="top">
                <el-tag v-if="item.versions.length == 1">{{ item.curVersion }}</el-tag>
                <el-dropdown v-else :trigger="currentPage == 1 ?'hover' : 'click'" size="small" type="primary" @command="(ver: string) => item.setVersion(ver)">
                  <el-button type="success" size="small" plain>{{ item.curVersion }}</el-button>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item :command="v.version" v-for="v in item.versions">{{ v.version }}</el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </el-tooltip>
              <el-tooltip :content="t('mapCard.openWayTooltip')" placement="bottom" v-if="!item.maptype">
                <el-radio-group v-model="item.curMapOpenway" size="small">
                  <el-radio-button value="内存">{{ t('mapCard.openWayMemory') }}</el-radio-button>
                  <el-radio-button value="栅格">{{ t('mapCard.openWayRaster') }}</el-radio-button>
                  <el-radio-button value="矢量">{{ t('mapCard.openWayVector') }}</el-radio-button>
                </el-radio-group>
              </el-tooltip>
              <el-tag style="margin-left:125px" type="success" v-else>{{ t('mapCard.imageTag') }}</el-tag>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script lang="ts" setup>
import { useRouter } from 'vue-router'
import { useLocalePath } from '~/composables/useLocalePath'
import { useI18n } from 'vue-i18n'
import { ElMessage } from 'element-plus'
import { Picture as IconPicture, Loading, Search } from '@element-plus/icons-vue'
import { ref, watch, onMounted, computed } from 'vue'
import { useAppStore } from '~/store/app'
import vjmap from 'vjmap';
import { getInput, inputPassword, showConfirm, showError } from '~/utils/ui'
import { dialog } from '~/lib/dialog';
import permission from '~/views/Dialog/permission.vue'
import SvgIcon from '~/components/SvgIcon.vue'
import workspaceMgr from '../Dialog/workspaceMgr.vue';
import imageMapBounds from '~/views/Dialog/imageMapBounds.vue'
import { open3dMap } from '~/utils/map';
const { t, locale } = useI18n();
const app = useAppStore();
const router = useRouter();
const { localePath } = useLocalePath();
const mapCards = ref<any>([]);
const currentPage = ref(1);
const pageSize = ref(app.pageCount || 30);
const curWorkspace = ref("");
const workspaces = ref<any>([]);
// 添加搜索、排序相关变量
const searchKey = ref(app.mapCardState?.searchKey || '');
const sortType = ref(app.mapCardState?.sortType || '更新时间');
const sortOrder = ref(app.mapCardState?.sortOrder || '正序');

// Restore saved currentPage from app store if available
if (app.mapCardState && app.mapCardState.currentPage) {
  currentPage.value = app.mapCardState.currentPage;
}

// Watch changes to currentPage and save to app store
watch(
  () => currentPage.value,
  (value) => {
    if (app.mapCardState) {
      app.mapCardState.currentPage = value;
    }
  }
)

// Watch changes to sort and search fields and save to app store
watch(sortType, (value) => {
  if (app.mapCardState) {
    app.mapCardState.sortType = value;
  }
  listMap(props.options);
});

watch(sortOrder, (value) => {
  if (app.mapCardState) {
    app.mapCardState.sortOrder = value;
  }
  listMap(props.options);
});

watch(searchKey, (value) => {
  if (app.mapCardState) {
    app.mapCardState.searchKey = value;
  }
  listMap(props.options);
});

const emit = defineEmits(['mapCountChange'])
interface PropOptions {
  mapType?: String
  sortType?: String
  sortOrder?: String
  searchKey?: String
}
const props = defineProps<{
  options: PropOptions
}>()

watch(
  () => props.options,
  (value) => {
    listMap(value)
  },
  { deep: true }
)

watch(
  () => app.mapInfos,
  () => {
    listMap(props.options)
  },
  { deep: false }
)

onMounted(async () => {
  // Restore page size from app store if available
  if (app.mapCardState && app.mapCardState.pageSize) {
    pageSize.value = app.mapCardState.pageSize;
  }
  await getWorkspaces();
  listMap(props.options);
})

const handleSizeChange = (val: number) => {
  app.pageCount = val;
  if (app.mapCardState) {
    app.mapCardState.pageSize = val;
  }
}


 const curPageMapCards = computed(() => {
  let offset = (currentPage.value - 1) * pageSize.value;
  return (offset + pageSize.value >= mapCards.value.length) ? mapCards.value.slice(offset, mapCards.value.length) : mapCards.value.slice(offset, offset + pageSize.value);
 });

const listMap = (opts: PropOptions) => {
  let cards = [];
  let infos = app.mapInfos as any;
  let svc = new vjmap.Service(app.serviceUrl, app.accessToken);
  // 切换至指定工作区
  svc.switchWorkspace(app.curWorkspace);
  if (app.accessKey) {
      app.accessKey.split(";").map((key: string)=> svc.addAccessKey(key));
  }
  for (let m in infos) {
    let item: any = {};
    item.mapId = m;
    // 根据条件过滤 (mapAll | mapSys | mapSelf)
    if (opts.mapType == 'mapSys') {
      if (item.mapId.indexOf('sys_') != 0) continue;
    } else if (opts.mapType == 'mapSelf') {
      if (!app.myMapIds.includes(item.mapId as never)) continue;
    }
    // 搜索 - 使用本地searchKey
    if (searchKey.value) {
      if (item.mapId.indexOf(searchKey.value) < 0) {
        let uploadnames = infos[m].map((item: any) => item.uploadname);
        if (!uploadnames.some((uploadname: string) => uploadname.includes(searchKey.value))) {
          let filenames = infos[m].map((item: any) => item.filename);
          if (!filenames.some((filename: string) => filename.includes(searchKey.value))) {
            continue;
          }
        }
      }
    }
    item.versions = infos[m].sort((a: any, b: any) => {
      let av = +a.version.substring(1); // 把版本前端的v去了，然后转为数字
      let bv = +b.version.substring(1);
      return bv - av;
    }); // 根据版本号排序，把最新的版本放前面
    let maxVersion = item.versions[0];

    item.setVersion = function (ver: string) {
      let findVer = this.versions.find((v: any) => v.version == ver);
      this.curVersion = findVer.version; // 版本号
      this.curGeom = findVer.geom; // 几何渲染打开
      this.curStatus = findVer.status; // 状态 working(正在处理),  finish(处理完成), error(处理错误)
      this.curImgUrl = svc.thumbnailUrl(this.mapId, this.curVersion == "_" ? maxVersion.version : this.curVersion, 200, 200); // 图片地址
      this.curUploadname = findVer.uploadname; // 上传文件名
      this.curMtime = findVer.mtime; // 最近修改时间
      this.curErrMsg = findVer.errmsg // 如有错误，错误内容
      this.key = item.mapId + "_" + item.curVersion;
      this.mapdependencies = findVer.mapdependencies;//地图依赖
      this.maptype = findVer.maptype ?? ''; // 地图类型
      this.ismap3d = findVer.ismap3d ?? false; // 是否是3d地图
      this.passwordProtection = findVer.passwordProtection === true ? true: false; // 是否有密码保护

      this.curMapOpenway = this.curGeom ? '栅格' : '内存'; //  打开方式
    }
    item.setVersion(maxVersion.version); // 把最新的版本做为当前版本

    // 如果是协同图形，还需要加一个自动更新的最新版本，这样打开的时候，如果依赖的有变化，就会自动更新至最新版本
    if (item.mapdependencies) {
      let updateMaxVer = {...maxVersion, version: "_"};// 版本号改了就可以，改成_，表示用自动更新至最新版本，其他数据和当前最新版本的数据一样
      item.versions = [updateMaxVer, ...item.versions] ; //放到最前面
      item.setVersion(updateMaxVer.version); // 把自动更新的最新版本做为当前版本
    }

    // 打开地图的地址
    item.url = function () {
      let mapopenway = vjmap.MapOpenWay.GeomRender;
      let isVector = false;
      if (this.curMapOpenway == '内存') {
        mapopenway = vjmap.MapOpenWay.Memory;
      } else if (this.curMapOpenway == '矢量') {
        isVector = true;
      }
      let workspace = "";
      if (app.curWorkspace) {
        workspace = `&workspace=${app.curWorkspace}`
      }
      return `/map/${this.mapId}?version=${this.curVersion}&mapopenway=${mapopenway}&vector=${isVector}${workspace}`
    }

    // 得到地图依赖的内容
    item.getMapdependenciesContent = function() {
        let content = item.mapdependencies.split('||').map((item: string) => {
        return `<a href="#/upload?mapid=${item}" target="_blank" class="a_update_map">${item}</a>     <a href="#/map/${item}" target="_blank" class="a_update_map">在线绘制更新</a>`
      })
      return `<div style="background:#E9FFE9">当所依赖的图形更新时,<br/>打开协同图形会自动更新至最新版本!<br/>所依赖的图形名称为(点击图名称进行上传更新):<br/>或者点击在线更新，在绘图工具里绘制图形，点击最下面的保存更新图形<br/>${content.join('<br/>')}</div>`
    }

    cards.push(item);
  }
  // 排序
  if (sortType.value == "更新时间") {
    cards.sort((a, b) => {
      if (a.curMtime < b.curMtime) {
        return 1;
      }
      if (a.curMtime > b.curMtime) {
        return -1;
      }
      return 0;
    });
  } else if (sortType.value == "文件名称") {
    cards.sort((a, b) => {
      if (a.mapId < b.mapId) {
        return -1;
      }
      if (a.mapId > b.mapId) {
        return 1;
      }
      return 0;
    });
  }
  if (sortOrder.value == "倒序") {
    mapCards.value = cards.reverse();
  } else {
    mapCards.value = cards;
  }
  emit("mapCountChange", opts.mapType, cards.length);
}

//  


const aiChatMap = (item: any) => {
  let url = app.serviceUrl.replace("api/v1", "") + "_mapviewer?";
  let param: Record<string, any> = {};
  param["render"] = 1; // 默认几何栅格
  if (item.curMapOpenway == '内存') {
    param["render"] = 0; // 内存直接打开
  } else  if (item.curMapOpenway == '矢量') {
    param["render"] = 2; // 默认几何矢量
  } 

  param["mapid"] = item.mapId;
  param["version"] = item.curVersion;

  param["light"] = app.lightTheme;

  param["title"] = `${t('common.productName')}${t('mapCard.aiChatTooltip')} ${item.mapId}-${item.curVersion}`;

  param["mobile"] = false;
  param["enableClickHighlight"] = false;
  param["enableAiMcpChat"] = true;
  param['token'] = app.accessToken;
  if (app.curWorkspace) {
      param['workspace'] = app.curWorkspace;
  }

  url = url + Object.keys(param).map(item => item + "=" + param[item]).join("&");
  window.open(url,'_blank')
}
// 刷新图形
const refreshMap = async () => await app.getMapInfos();

const mapRunCmd = async (item: any, cmd: string) => {
  let svc = new vjmap.Service(app.serviceUrl, app.accessToken);
  // 切换至指定工作区
  svc.switchWorkspace(app.curWorkspace);
  if (app.accessKey) {
      app.accessKey.split(";").map((key: string)=> svc.addAccessKey(key));
  }
  try {
    let isNeedRefresh = false;
    if (cmd == "update") {
      router.push(localePath(`/upload?mapid=${item.mapId}`));
      return
    } else if (cmd == "editInWebCAD") {
      let href = window.location.origin + window.location.pathname;
      if (href.indexOf("cloud") >= 0) {
        href = href.replace("cloud", "webcad");
      } else {
        href = "https://vjmap.com/app/webcad/";
      }
      let params = `?vcad_mapid=${item.mapId}`;
      if (item.curVersion && item.curVersion !== '_') {
        params += `&vcad_version=${item.curVersion}`;
      }
      if (app.curWorkspace) {
        params += `&vcad_workspace=${app.curWorkspace}`;
      }
      if (locale.value === 'en') {
        params += `&lang=en`;
      }
      window.open(href + params, '_blank');
      return
    } if (cmd == "renameMapId") {
      if (item.passwordProtection) {
        // 如果有密码保护，并且输入密码或supterKey才能操作。不能输入accessKey， accessKey没有此权限
        await inputPassword(svc, t('mapCard.inputPwdOrKey'), item.mapId);
      }
      // 重命名图形名称
      let newMapId = await getInput(t('mapCard.renameTitle'), t('mapCard.renamePrompt'), item.mapId);
      let res = await svc.cmdRenameMap(item.mapId, newMapId as string);
      if (res.error) {
        showError(t('mapCard.renameFailed') + res.reason);
      } else {
         ElMessage({
          type: 'success',
          message: t('common.success'),
        })
        refreshMap();
      }
      return
    } else if (cmd == "delver") {
      // 删除版本
      if (item.passwordProtection) {
        await inputPassword(svc, t('mapCard.inputPwdOrKey'), item.mapId);
      }
      await showConfirm(t('mapCard.confirmDelVer', { mapId: item.mapId, version: item.curVersion }));
      let res = await svc.cmdDeleteMap(item.mapId, item.curVersion);
      if (res.error) {
        showError(res.reason);
        return;
      }
      isNeedRefresh = true;
    } else if (cmd == "delretain3ver") {
      if (item.passwordProtection) {
        await inputPassword(svc, t('mapCard.inputPwdOrKey'), item.mapId);
      }
      // 删除版本
      await showConfirm(t('mapCard.confirmDelRetain3', { mapId: item.mapId }));
      let res = await svc.cmdDeleteMap(item.mapId,"*", 3);
      if (res.error) {
        showError(res.reason);
        return;
      }
      isNeedRefresh = true;
    } else if (cmd == "delmap") {
      if (item.passwordProtection) {
        await inputPassword(svc, t('mapCard.inputPwdOrKey'), item.mapId);
      }
      // 删除地图
      await showConfirm(t('mapCard.confirmDelMap', { mapId: item.mapId }));
      let res = await svc.cmdDeleteMap(item.mapId, "*"); // * 代表所有版本
      if (res.error) {
        showError(res.reason);
        return;
      }
      isNeedRefresh = true;
    } else if (cmd == "clearCache") {
      if (item.passwordProtection) {
        await inputPassword(svc, t('mapCard.inputPwdOrKey'), item.mapId);
      }
      // 删除地图
      await showConfirm(t('mapCard.confirmClearCache', { mapId: item.mapId, version: item.curVersion }));
      await svc.cmdClearMapCache(item.mapId, item.curVersion);
      isNeedRefresh = true;
    } else if (cmd == "setPassword") {
      // 设置密码
      let res = await dialog({
          is: permission,
          props: {
            opType: 0,
            mapId: item.mapId,
            svc
          },
          showBtn: false,
      })
      if (res && res.cancel) return;
      isNeedRefresh = true;
    } else if (cmd == "modifyPassword") {
      // 修改密码
      let res = await dialog({
          is: permission,
          props: {
            opType: 1,
            mapId: item.mapId,
            svc
          },
          showBtn: false,
      })
      if (res && res.cancel) return;
      isNeedRefresh = true;
    } else if (cmd == "getAccessKey") {
      // 获取accessKey
      let res = await dialog({
          is: permission,
          props: {
            opType: 2,
            mapId: item.mapId,
            svc
          },
          showBtn: false,
      })
      return;
    } else if (cmd == "resetAccessKey") {
      // 重置accessKey
      let res = await dialog({
          is: permission,
          props: {
            opType: 3,
            mapId: item.mapId,
            svc
          },
          showBtn: false,
      })
      if (res && res.cancel) return;
    } else if (cmd == "setImageMapBounds") {
      let meta = await svc.metadata(item.mapId, item.version);
      let res = await dialog({
          is: imageMapBounds,
          props: {
            ...meta
          },
          showBtn: false,
      })
      if (res && res.cancel) return;
      await svc.updateMetadata(res, item.mapId, item.version);
    } else if (cmd == "sortBySimilarity") {
      // 地图相似度排序
      let result = await svc.execCommand("imageSimilarity", {
        mapid: item.mapId,
        version: item.version
      }, "_null", "v1");

      if (result.error) {
        showError(result.error);
        return;
      }
      if (result.ids && Array.isArray(result.ids)) {
        currentPage.value = 1;
        result.ids = result.ids.filter((id: string) => mapCards.value.some((card: any) => card.mapId === id));
        mapCards.value.sort((a: any, b: any) => {
          const indexA = result.ids.indexOf(a.mapId);
          const indexB = result.ids.indexOf(b.mapId);
          if (indexA === -1) return 1; // a is not in result.ids, place it at the end
          if (indexB === -1) return -1; // b is not in result.ids, place it at the end
          return indexA - indexB; // both are in result.ids, sort by their indices
        });
      }
    }
    if (isNeedRefresh) refreshMap();
    ElMessage({
      type: 'success',
      message: t('common.success'),
    })
  } catch (error) {
    showError(t('common.opFailed'), error)
  }
}


// 获取所有工作区
const getWorkspaces = async ()=> {
  try {
    let svc = new vjmap.Service(app.serviceUrl, app.accessToken);
    let res = await svc.getWorkspaces() || [];
    // 把非公开的工作区过滤了。如果不是root权限的token去获取的话，非公开的工作区名称将返回空
    res = res.filter((e: any) => e.name != "");
    let idx = 0;
    workspaces.value = res.map((w: any) => {
      return {
        ...w,
        index: ++idx,
        label: (w.alias ? `${w.alias}(${w.name})` : w.name) ,
        name: w.name
      }
    })
    // 把默认工作区加上，放到第一个
    workspaces.value = [
      {
        index: 0,
        label: t('mapCard.defaultWorkspace'),
        name: ""
      },
      ...workspaces.value
    ]
    let findIdx = workspaces.value.findIndex((w: any) => w.name == app.curWorkspace);
    if (findIdx >= 0) {
      // 如果找到了之前设置的工作区，则用当前设置的工作区做为默认
      curWorkspace.value = app.curWorkspace;
      app.curWorkspaceAlias = workspaces.value[findIdx].alias;
    } else {
      app.curWorkspace = ""; // 没找到设置的工作区，用默认的工作区
      app.curWorkspaceAlias = "";
    }
  } catch (error) {
    showError(t('common.opFailed'), error)
  }
}

// 选择工作区改变事件
const changeWorkspace = async () => {
  app.curWorkspace = curWorkspace.value;
  app.curWorkspaceAlias = "";
  let findIdx = workspaces.value.findIndex((w: any) => w.name == app.curWorkspace);
  if (findIdx >= 0) {
    app.curWorkspaceAlias = workspaces.value[findIdx].alias;
  }
  await refreshMap();
}

const showWorkspaceMgr = async () => {
    await dialog({
        is: workspaceMgr,
        showBtn: false
    })
}
</script>

<style lang="scss" scoped>
.map-card-group {
  width: 100%;

 
  .rmargin10 {
    margin-right: 10px;
  }
  .card-image {
    height: 200px;
    width: 200px;
  }

  .card-image-lock {
    height: 200px;
    width: 200px;
    opacity: 0.4;
  }

  .card-col {
    padding: 5px;
  }

  .card-imge {
    height: 200px;
    width: 200px;
    display: flex;
    justify-content: center;
    align-items: center;
    flex-direction: column;
    color: var(--el-text-color-secondary);
    font-size: 16px;
  }

  .bg-working {
    background: #dcfae8;
  }

  .bg-error {
    background: #faecec;
  }

  .card-bottom {
    padding: 2px;
    font-size: 14px;

    .operation {
      display: flex;
      height: 40px;
      flex-direction: row;
      align-items: center;
      justify-content: space-around;
    }
  }

  .text-ellipsis {
    white-space: nowrap;
    text-overflow: ellipsis;
    overflow: hidden;
    word-break: break-all;
    width: 200px;
  }

  .width150 {
    width: 150px !important;
  }

  .co-map-tag {
    position: absolute;
    right: 3px;
    top: 3px
  }

  .map-lock {
    position: absolute;
    left: 68px;
    top: 68px
  }

  .map-aichat {
    position: absolute;
    left: 2px;
    top: 2px
  }

  .card-item {
    position: relative;
  }
}
</style>
