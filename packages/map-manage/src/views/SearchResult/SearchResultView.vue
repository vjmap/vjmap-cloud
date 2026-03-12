<template>
  <div class="search-result-layout">
    <!-- 左右两栏布局 -->
    <div class="search-result-container">
      <!-- 左侧搜索结果 -->
      <div class="search-result-left">
        <div v-if="loading" class="loading-container">
          <el-skeleton :rows="10" animated />
        </div>
        <div v-else-if="mapGroups.length === 0" class="empty-result">
          <el-empty :description="t('searchResult.noResult')" />
        </div>
        <div v-else class="results-panel">
          <div class="result-header">
            <div class="result-stats">{{ t('searchResult.found') }} <span class="highlight-number">{{ mapGroups.length }}</span> {{ t('searchResult.maps') }}{{ t('searchResult.total') }} <span
                class="highlight-number">{{ totalCount }}</span> {{ t('searchResult.results') }}</div>
            <div class="result-pagination">
              <el-pagination v-model:current-page="currentPage" v-model:page-size="pageSize"
                :page-sizes="[5, 10, 20, 50, 100]" size="small" layout="sizes, prev, pager, next"
                :total="mapGroups.length" @size-change="handleSizeChange" @current-change="handleCurrentChange" />
            </div>
          </div>

          <!-- 搜索结果列表，每个mapId一项 -->
          <div class="map-group-list">
            <div v-for="(group, index) in currentPageGroups" :key="group.mapId" class="map-group-item"
              :class="{ 'active': selectedMapGroup === group.mapId }" @click.self="selectMapGroup(group)">
              <!-- 左侧为地图卡片 -->
              <div class="map-card-wrapper">
                <div v-if="group.card" class="map-card-container">
                  <el-card class="card-item" :id="group.mapId" shadow="hover"
                    :body-style="{ padding: '0px', color: '#0000ff' }" @mouseenter="() => group.card.showAiChat = true"
                    @mouseleave="() => delete group.card.showAiChat">
                    <div class="map-image-container" @click="openMapInNewWindow(group.card)">
                      <div v-if="group.card.curStatus == 'working'" class="card-imge bg-working">
                        <el-icon>
                          <Loading />
                        </el-icon>
                        <div>{{ t('mapCard.processing') }}</div>
                      </div>
                      <div v-else-if="group.card.curStatus == 'error'" class="card-imge bg-error">
                        <el-icon>
                          <Picture />
                        </el-icon>
                        <div>{{ group.card.curErrMsg || t('mapCard.openFailed') }}</div>
                      </div>
                      <div v-else>
                        <el-image :key="group.card.key" :src="group.card.curImgUrl" lazy
                          :class="group.card.passwordProtection ? 'card-image-lock' : 'card-image'">
                          <template #error>
                            <div class="card-imge">
                              <el-icon>
                                <Picture />
                              </el-icon>
                              <div v-if="group.card.curErrMsg">
                                {{ group.card.curErrMsg }}
                              </div>
                            </div>
                          </template>
                        </el-image>
                        <SvgIcon v-if="group.card.passwordProtection" name="lock" :width="64" :height="64"
                          color="#880015" class="map-lock">
                        </SvgIcon>
                        <el-tooltip v-if="group.card.mapdependencies" :content="group.card.getMapdependenciesContent()"
                          raw-content effect="light">
                          <el-tag class="co-map-tag" type="success">{{ t('mapCard.coopTag') }}</el-tag>
                        </el-tooltip>
                        <el-tooltip v-if="group.card.ismap3d" :content="t('mapCard.map3dTooltip')" raw-content effect="light">
                          <el-tag class="co-map-tag" type="success"
                            @click.prevent="() => open3dMap(group.card, app)">{{ t('mapCard.map3dTag') }}</el-tag>
                        </el-tooltip>
                        <el-tooltip v-if="group.card.showAiChat && app.showAiChatButton"
                          :content="`${t('common.productName')}${t('mapCard.aiChatTooltip')}`" raw-content effect="light">
                          <SvgIcon name="aichat" :width="32" :height="32" class="map-aichat"
                            @click.prevent="() => aiChatMap(group.card)">
                          </SvgIcon>
                        </el-tooltip>
                      </div>
                    </div>
                    <div class="card-bottom">
                      <div class="operation">
                        <div class="text-ellipsis width150" :title="group.card.mapId">{{ t('mapCard.mapName') }}: {{ group.card.mapId }}</div>
                        <el-dropdown size="small" type="primary" trigger="click"
                          @command="(cmd: string) => mapRunCmd(group.card, cmd)">
                          <el-button type="primary" size="small" plain>{{ t('mapCard.operate') }}</el-button>
                          <template #dropdown>
                            <el-dropdown-menu>
                              <el-dropdown-item command="update">{{ t('mapCard.opUpdate') }}</el-dropdown-item>
                              <el-dropdown-item command="renameMapId">{{ t('mapCard.opRename') }}</el-dropdown-item>
                              <el-dropdown-item command="delver">{{ t('mapCard.opDelVer') }}</el-dropdown-item>
                              <el-dropdown-item command="delretain3ver"
                                v-if="group.card.versions.length > 3">{{ t('mapCard.opDelRetain3') }}</el-dropdown-item>
                              <el-dropdown-item command="delmap">{{ t('mapCard.opDelMap') }}</el-dropdown-item>
                              <el-dropdown-item command="clearCache">{{ t('mapCard.opClearCache') }}</el-dropdown-item>
                            </el-dropdown-menu>
                          </template>
                        </el-dropdown>
                      </div>
                      <div class="text-ellipsis" :title="group.card.curUploadname">{{ t('mapCard.fileName') }}: {{ group.card.curUploadname }}
                      </div>
                      <div class="operation">
                        <el-tooltip :content="t('mapCard.curVersionTooltip')" placement="top">
                          <el-tag v-if="group.card.versions.length == 1">{{ group.card.curVersion }}</el-tag>
                          <el-dropdown v-else size="small" type="primary" trigger="click"
                            @command="(ver: string) => versionChange(group.card, ver)">
                            <el-button type="success" size="small" plain>
                              {{ group.card.curVersion }}
                            </el-button>
                            <template #dropdown>
                              <el-dropdown-menu>
                                <el-dropdown-item v-for="v in group.card.versions" :key="v.version"
                                  :command="v.version">
                                  {{ v.version }}
                                  <span
                                    v-if="group.card.versionScores && group.card.versionScores[v.version.substring(1)]">
                                    ({{ t('searchResult.matchScore') }}:{{ group.card.versionScores[v.version.substring(1)].toFixed(2) }})
                                  </span>
                                </el-dropdown-item>
                              </el-dropdown-menu>
                            </template>
                          </el-dropdown>
                        </el-tooltip>
                        <el-tooltip :content="t('mapCard.openWayTooltip')" placement="bottom" v-if="!group.card.maptype">
                          <el-radio-group v-model="group.card.curMapOpenway" size="small">
                            <el-radio-button label="内存">{{ t('mapCard.openWayMemory') }}</el-radio-button>
                            <el-radio-button label="栅格">{{ t('mapCard.openWayRaster') }}</el-radio-button>
                            <el-radio-button label="矢量">{{ t('mapCard.openWayVector') }}</el-radio-button>
                          </el-radio-group>
                        </el-tooltip>
                        <el-tag style="margin-left:125px" type="success" v-else>{{ t('mapCard.imageTag') }}</el-tag>
                      </div>
                    </div>
                  </el-card>
                </div>
              </div>

              <!-- 右侧为命中结果统计 -->
              <div class="hit-stats" @click="selectMapGroup(group)">
                <!-- 匹配项表格：默认显示每个地图的最高分版本匹配内容 -->
                <div class="hit-details">
                  <h4 class="hit-table-title">
                    {{ t('searchResult.matchContent') }}（{{ t('searchResult.total') }}
                    <span class="highlight-number">{{
                      (group.allHits && group.card && group.card.curVersion) ?
                        (group.allHits.get(`${group.mapId}_${group.card.curVersion}`) || []).length : 0
                    }}</span>
                    {{ t('searchResult.items') }}）：
                  </h4>
                  <el-table :data="group.allHits && group.card && group.card.curVersion ?
                    (group.allHits.get(`${group.mapId}_${group.card.curVersion}`) || [])
                      .sort((a, b) => sortFunction(a, b)) : []" style="width: 100%" size="small"
                    max-height="300" :header-cell-style="{ background: '#f5f7fa', color: '#606266' }"
                    @row-click="(row: SearchResult) => selectMapGroup(group, false, row)">
                    <el-table-column prop="content" :label="t('searchResult.colContent')" min-width="200" sortable>
                      <template #default="scope">
                        <el-tooltip :content="scope.row.content" placement="top" :show-after="500">
                          <div class="content-cell">
                            <span v-if="hasSearchQuery" v-html="highlightContent(scope.row.content)"></span>
                            <span v-else>{{ scope.row.content }}</span>
                          </div>
                        </el-tooltip>
                      </template>
                    </el-table-column>
                    <el-table-column prop="score" :label="t('searchResult.colScore')" width="90" sortable 
                      :sort-method="(a: SearchResult, b: SearchResult) => (b.score || 0) - (a.score || 0)" 
                      @sort-change="handleSortChange">
                      <template #default="scope">
                        <el-tag type="success" size="small">{{ scope.row.score ? scope.row.score.toFixed(2) : 'N/A'
                          }}</el-tag>
                      </template>
                    </el-table-column>
                    <el-table-column prop="type" :label="t('searchResult.colType')" width="70" sortable
                      :sort-method="(a: SearchResult, b: SearchResult) => a.type - b.type">
                      <template #default="scope">
                        <el-tag :type="getTypeTagType(scope.row.type)" size="small">{{ getTypeName(scope.row.type)
                          }}</el-tag>
                      </template>
                    </el-table-column>
                    <el-table-column :label="t('searchResult.colAround')" width="70" prop="distance">
                      <template #default="scope">
                        <el-tooltip 
                          :content="t('searchResult.distanceRefTip')"
                          placement="top"
                          :show-after="300"
                        >
                          <el-button
                            plain
                            :type="scope.row.isDistanceRef ? 'primary' : 'info'"
                            size="small"
                            @click.stop="sortByDistance(scope.row, group)"
                            style="transform: scale(0.8); margin: 0 auto; display: block; min-height: auto; line-height: 1;"
                          >
                            {{ scope.row.isDistanceRef ? t('searchResult.refPoint') : ((scope.row.distance !== undefined && scope.row.distance !== Infinity && !isNaN(scope.row.distance)) ? scope.row.distance.toFixed(0) : t('searchResult.sortBtn')) }}
                          </el-button>
                        </el-tooltip>
                      </template>
                    </el-table-column>
                  </el-table>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 右侧地图显示 -->
      <div class="search-result-right">
        <div v-if="!selectedMapGroup" class="map-placeholder">
          <el-empty :description="t('searchResult.selectMap')" />
        </div>
        <div v-else class="map-container">
          <div id="map-view-container" class="map-view"></div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watchEffect, onMounted, computed, onBeforeUnmount, nextTick, watch, onUnmounted } from 'vue';
import { useAppStore } from '~/store/app';
import vjmap from 'vjmap';
import { createCadMap } from '~/utils/newmap';
import { Picture, Loading, Lock } from '@element-plus/icons-vue';
import { useRouter } from 'vue-router';
import { useLocalePath } from '~/composables/useLocalePath';
import { useI18n } from 'vue-i18n';
import SvgIcon from '~/components/SvgIcon.vue';
import { showError, inputPassword, showConfirm, getInput } from '~/utils/ui';
import { ElMessage, ElMessageBox } from 'element-plus';
import { open3dMap } from '~/utils/map';
import { addMapSearchResultButton, showMapSearchResult } from '~/lib/mapSearchResult';
import 'vjmap/dist/vjmap.min.css'
import vjcommon from 'vjcommon';
interface SearchResult {
  id: string;
  map_ver: string;
  content: string;
  type: number;
  min_x: number;
  min_y: number;
  max_x: number;
  max_y: number;
  props: any;
  create_time: string;
  workspace: string;
  data: string;
  score?: number;
  distance?: number; // 到当前视图中心的距离
  isDistanceRef?: boolean; // 是否为距离参照点
}

interface MapVerGroup {
  map_ver: string;
  count: number;
  hits: SearchResult[];
}

interface MapGroup {
  mapId: string;
  versions: string[];
  hitCount: number;
  hitTypeStats: Record<string, number>;
  sampleHits: SearchResult[];
  maxScore: number;
  versionScores: Record<string, number>;
  card?: any;
  allHits?: Map<string, SearchResult[]>; // 按版本存储的所有命中结果
}

const props = defineProps({
  query: {
    type: String,
    default: ''
  },
  mapVer: {
    type: String,
    default: ''
  },
  docType: {
    type: String,
    default: ''
  },
  workspace: {
    type: String,
    default: ''
  },
  boundingBox: {
    type: String,
    default: ''
  },
  timeRange: {
    type: String,
    default: ''
  },
  limit: {
    type: Number,
    default: 1000
  }
});

const { t } = useI18n();
const router = useRouter();
const { localePath } = useLocalePath();
const app = useAppStore();
const loading = ref(true);
const mapVerGroups = ref<MapVerGroup[]>([]);
const mapGroups = ref<MapGroup[]>([]);
const totalCount = ref(0);
const currentPage = ref(1);
const pageSize = ref(5); // 固定每页5条数据
const currentMap = ref<any>(null);

// 选中的地图组和相关数据
const selectedMapGroup = ref<string | null>(null);
const selectedMapData = ref<any>(null);
const selectedVersion = ref<string>('');

// 排序相关的状态
const sortBy = ref<string>('score'); // 默认按匹配分数排序
const sortOrder = ref<'ascending' | 'descending'>('descending'); // 默认降序
const sortFunction = (a: SearchResult, b: SearchResult): number => {
  if (sortBy.value === 'score') {
    return sortOrder.value === 'descending' ? 
      (b.score || 0) - (a.score || 0) : 
      (a.score || 0) - (b.score || 0);
  } else if (sortBy.value === 'distance') {
    return sortOrder.value === 'descending' ? 
      (b.distance || Infinity) - (a.distance || Infinity) : 
      (a.distance || Infinity) - (b.distance || Infinity);
  }
  return 0;
};

// 处理表格排序变化
const handleSortChange = (column: { prop: string, order: 'ascending' | 'descending' | null }) => {
  if (column.prop && column.order) {
    sortBy.value = column.prop;
    sortOrder.value = column.order as 'ascending' | 'descending';
  } else {
    // 如果用户取消排序，恢复默认排序
    sortBy.value = 'score';
    sortOrder.value = 'descending';
  }
  
  if (currentMap.value && selectedMapGroup.value) {
    // 更新所有搜索结果的距离信息
    updateDistances();
  }
};

// 文档类型名称映射
const typeNameMap = computed<Record<number, string>>(() => ({
  1: t('searchResult.type1'),
  2: t('searchResult.type2'),
  3: t('searchResult.type3'),
  4: t('searchResult.type4'),
  5: t('searchResult.type5'),
  6: t('searchResult.type6'),
  7: t('searchResult.type7'),
  8: t('searchResult.type8'),
  9: t('searchResult.type9'),
}));

// 计算当前页的地图组
const currentPageGroups = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value;
  const end = start + pageSize.value;
  return mapGroups.value.slice(start, end);
});

// 根据类型ID获取类型名称
const getTypeName = (typeId: number): string => {
  return typeNameMap.value[typeId] || `${t('searchResult.typePrefix')}${typeId}`;
};

// 根据类型ID获取标签类型
const getTypeTagType = (typeId: number): string => {
  switch (typeId) {
    case 5: // 图层
      return 'success';
    case 6: // 块名称
      return 'danger';
    case 7: // 线型名称
      return 'warning';
    case 8: // 填充符号名称
      return 'info';
    case 9: // 用户自定义
      return '';
    default:
      return 'primary';
  }
};

// 检查是否有搜索查询
const hasSearchQuery = computed(() => props.query && props.query.trim().length > 0);

// 高亮显示内容中的关键词
const highlightContent = (content: string): string => {
  if (!content || !props.query) return content;

  try {
    // 避免处理HTML标签
    if (content.includes('<') && content.includes('>')) {
      // 如果内容包含HTML标签，仅做简单高亮处理
      const escapedQuery = props.query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (escapedQuery.length > 0) {
        const regex = new RegExp(escapedQuery, 'gi');
        return content.replace(regex, match =>
          `<span style="background-color: #ffeaa7; color: #d35400; font-weight: bold;">${match}</span>`
        );
      }
      return content;
    }

    // 清理关键词
    const fullQuery = props.query.trim().replace(/[+\-"*~]/g, ' ');

    // 拆分成多个关键词
    let keywords = fullQuery.split(/\s+/).filter(k => k.length > 0);

    // 额外添加关键词的部分匹配，例如"机器人"会添加"机器"和"人"
    const additionalKeywords = new Set<string>();
    keywords.forEach(keyword => {
      if (keyword.length > 1) {
        // 中文单字处理
        for (let i = 0; i < keyword.length; i++) {
          const char = keyword.charAt(i);
          if (/[\u4e00-\u9fa5]/.test(char)) { // 是中文字符
            additionalKeywords.add(char);
          }
        }

        // 处理中文词组，如"机器人"分解为"机器"和"人"
        if (keyword.length > 1 && /[\u4e00-\u9fa5]/.test(keyword)) {
          for (let i = 1; i < keyword.length; i++) {
            additionalKeywords.add(keyword.substring(0, i));
            additionalKeywords.add(keyword.substring(i));
          }
        }
      }
    });

    // 合并关键词并按长度排序
    keywords = [...keywords, ...additionalKeywords]
      .filter((v, i, a) => a.indexOf(v) === i) // 去重
      .sort((a, b) => b.length - a.length);

    if (keywords.length === 0) return content;

    // 使用一次操作处理所有关键词以提高性能
    const regex = new RegExp(
      keywords.map(k => `(${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`).join('|'),
      'gi'
    );

    // 处理重叠词的问题：使用临时标记而不是直接替换
    let resultHtml = content;
    let lastIndex = 0;
    const parts: string[] = [];

    // 使用正则表达式执行替换，只遍历一次文本
    let match;
    while ((match = regex.exec(resultHtml)) !== null) {
      // 检查这部分是否已经高亮过（通过索引判断）
      let isAlreadyHighlighted = false;

      // 防止无限循环
      if (match.index === regex.lastIndex) {
        regex.lastIndex++;
        continue;
      }

      // 添加未匹配部分
      if (match.index > lastIndex) {
        parts.push(resultHtml.substring(lastIndex, match.index));
      }

      // 添加高亮匹配部分
      parts.push(`<span style="background-color: #ffeaa7; color: #d35400; font-weight: bold;">${match[0]}</span>`);

      // 更新索引
      lastIndex = regex.lastIndex;
    }

    // 添加剩余部分
    if (lastIndex < resultHtml.length) {
      parts.push(resultHtml.substring(lastIndex));
    }

    return parts.join('');
  } catch (error) {
    return content;
  }
};

// 处理页码变化
const handleCurrentChange = (page: number): void => {
  currentPage.value = page;
};

// 处理每页数量变化
const handleSizeChange = (size: number): void => {
  pageSize.value = size;
  currentPage.value = 1;
};

// 构建查询参数
const buildSearchParams = (): Record<string, string | number | boolean> => {
  const params: Record<string, string | number | boolean> = {
    query: props.query,
    limit: props.limit,
    offset: 0,
    facet: true,
    workspace: app.curWorkspace
  };

  if (props.mapVer) params.map_ver = props.mapVer;
  if (props.docType) params.type = props.docType;
  if (props.workspace) params.workspace = props.workspace;
  if (props.boundingBox) params.bounding_box = props.boundingBox;
  if (props.timeRange) params.time_range = props.timeRange;
  return params;
};

// 处理地图版本变更
const versionChange = (item: any, version: string) => {
  item.setVersion(version);
  // 如果是当前选中的地图，更新右侧显示
  if (selectedMapGroup.value === item.mapId) {
    selectedVersion.value = version;
    handleVersionChange(version);
  }
};

// AI聊天
const aiChatMap = (item: any) => {
  let url = app.serviceUrl.replace("api/v1", "") + "_mapviewer?";
  let param: Record<string, any> = {};
  param["render"] = 1; // 默认几何栅格
  if (item.curMapOpenway == '内存') {
    param["render"] = 0; // 内存直接打开
  } else if (item.curMapOpenway == '矢量') {
    param["render"] = 2; // 默认几何矢量
  }

  param["mapid"] = item.mapId;
  param["version"] = item.curVersion;
  param["light"] = app.lightTheme;
  param["title"] = `${item.mapId}-${item.curVersion}`;
  param["mobile"] = false;
  param["enableClickHighlight"] = false;
  param["enableAiChat"] = true;
  param['token'] = app.accessToken;

  if (app.curWorkspace) {
    param['workspace'] = app.curWorkspace;
  }

  url = url + Object.keys(param).map(item => item + "=" + param[item]).join("&");
  window.open(url, '_blank');
};

// 地图操作命令
const mapRunCmd = async (item: any, cmd: string) => {
  let svc = new vjmap.Service(app.serviceUrl, app.accessToken);
  // 切换至指定工作区
  svc.switchWorkspace(app.curWorkspace);
  if (app.accessKey) {
    app.accessKey.split(";").map((key: string) => svc.addAccessKey(key));
  }
  try {
    let isNeedRefresh = false;
    if (cmd == "update") {
      // 更新
      router.push(localePath(`/upload?mapid=${item.mapId}`));
      return;
    } if (cmd == "renameMapId") {
      if (item.passwordProtection) {
        // 如果有密码保护，并且输入密码或supterKey才能操作。不能输入accessKey， accessKey没有此权限
        await inputPassword(svc, t('mapCard.inputPwdOrKey'), item.mapId);
      }
      let newMapId = await getInput(t('mapCard.renameTitle'), t('mapCard.renamePrompt'), item.mapId);
      let res = await svc.cmdRenameMap(item.mapId, newMapId as string);
      if (res.error) {
        showError(t('mapCard.renameFailed') + res.reason);
      } else {
        ElMessage({
          type: 'success',
          message: t('common.success'),
        });
        await refreshMap();
      }
      return;
    } else if (cmd == "delver") {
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
      await showConfirm(t('mapCard.confirmDelRetain3', { mapId: item.mapId }));
      let res = await svc.cmdDeleteMap(item.mapId, "*", 3);
      if (res.error) {
        showError(res.reason);
        return;
      }
      isNeedRefresh = true;
    } else if (cmd == "delmap") {
      if (item.passwordProtection) {
        await inputPassword(svc, t('mapCard.inputPwdOrKey'), item.mapId);
      }
      await showConfirm(t('mapCard.confirmDelMap', { mapId: item.mapId }));
      let res = await svc.cmdDeleteMap(item.mapId, "*");
      if (res.error) {
        showError(res.reason);
        return;
      }
      isNeedRefresh = true;
    } else if (cmd == "clearCache") {
      if (item.passwordProtection) {
        await inputPassword(svc, t('mapCard.inputPwdOrKey'), item.mapId);
      }
      await showConfirm(t('mapCard.confirmClearCache', { mapId: item.mapId, version: item.curVersion }));
      await svc.cmdClearMapCache(item.mapId, item.curVersion);
      isNeedRefresh = true;
    }

    if (isNeedRefresh) {
      await refreshMap();
    }

    ElMessage({
      type: 'success',
      message: t('common.success'),
    });
  } catch (error) {
    showError(t('common.opFailed'), error);
  }
};

// 刷新地图
const refreshMap = async () => {
  await app.getMapInfos();
  // 刷新后重新获取搜索结果
  await fetchSearchResults();
};

// 选择地图组
const selectMapGroup = async (group: MapGroup, isFirstLoad: boolean = false, row?: SearchResult) => {
  // 如果点击的是当前已选中的地图组，且版本没变，则不重复加载
  if (selectedMapGroup.value === group.mapId &&
    group.card &&
    selectedVersion.value === group.card.curVersion) {
    // 如果点击了具体的行，我们仍然需要处理该行的高亮
    if (row) {
      await highlightSearchResult(row);
      return;
    }
    return;
  }

  selectedMapGroup.value = group.mapId;
  await loadMapData(group.mapId, isFirstLoad, row);
};

// 加载地图数据
const loadMapData = async (mapId: string, isFirstLoad: boolean = false, row?: SearchResult) => {
  const svc = new vjmap.Service(app.serviceUrl, app.accessToken);
  if (app.curWorkspace) {
    svc.switchWorkspace(app.curWorkspace);
  }
  if (app.accessKey) {
    app.accessKey.split(";").map((key: string) => svc.addAccessKey(key));
  }

  try {
    // 获取当前地图组
    const currentGroup = mapGroups.value.find(g => g.mapId === mapId);
    if (!currentGroup) return;

    // 通过mapInfos获取地图详情
    const mapInfo = (app.mapInfos as Record<string, any>)[mapId];
    if (mapInfo) {
      const mapData: any = { mapId };

      // 使用该地图的卡片信息中已经排序好的版本列表
      if (currentGroup.card && currentGroup.card.versions) {
        mapData.versions = currentGroup.card.versions;

        // 直接使用卡片中选择的版本（已经是按分数排序后选择的最高分版本）
        const versionToUse = currentGroup.card.curVersion;

        // 如果当前已显示的地图和版本与要加载的相同，则直接返回，避免重复加载
        if (selectedMapData.value &&
          selectedMapData.value.mapId === mapId &&
          selectedVersion.value === versionToUse) {
          return;
        }

        selectedVersion.value = versionToUse;

        // 查找版本详细信息
        const versionInfo = mapData.versions.find((v: any) => v.version === versionToUse);
        if (versionInfo) {
          mapData.curVersion = versionInfo.version;
          mapData.curGeom = versionInfo.geom;
        } else {
          // 如果找不到，使用第一个版本
          const firstVersion = mapData.versions[0];
          selectedVersion.value = firstVersion.version;
          mapData.curVersion = firstVersion.version;
          mapData.curGeom = firstVersion.geom;
        }
      } else {
        // 后备逻辑：如果卡片信息不可用，使用传统方式
        mapData.versions = mapInfo.sort((a: any, b: any) => {
          const av = +a.version.substring(1);
          const bv = +b.version.substring(1);
          return bv - av;
        });

        const maxVersion = mapData.versions[0];

        // 如果当前已显示的地图和版本与要加载的相同，则直接返回，避免重复加载
        if (selectedMapData.value &&
          selectedMapData.value.mapId === mapId &&
          selectedVersion.value === maxVersion.version) {
          return;
        }

        selectedVersion.value = maxVersion.version;
        mapData.curVersion = maxVersion.version;
        mapData.curGeom = maxVersion.geom;
      }

      selectedMapData.value = mapData;

      // 显示地图
      await nextTick();
      await showMap(mapId, selectedVersion.value, isFirstLoad, row);
    }
  } catch (error) {
    console.error('加载地图数据失败:', error);
  }
};

// 处理版本变更
const handleVersionChange = async (version: string) => {
  if (selectedMapData.value && selectedMapGroup.value) {
    selectedVersion.value = version;
    await showMap(selectedMapGroup.value, version);
  }
};

// 显示地图
const showMap = async (mapId: string, version: string, isFirstLoad: boolean = false, row?: SearchResult) => {
  if (!mapId || !version) return;
  if (currentMap.value && currentMap.value._antPathAnimateLine) {
    currentMap.value._antPathAnimateLine.remove();
    delete currentMap.value._antPathAnimateLine;
  }

  console.log('showMap', mapId, version, isFirstLoad, row);
  const mapContainer = document.getElementById('map-view-container');
  if (!mapContainer) return;

  try {
    const svc = new vjmap.Service(app.serviceUrl, app.accessToken);
    if (app.curWorkspace) {
      svc.switchWorkspace(app.curWorkspace);
    }
    if (app.accessKey) {
      app.accessKey.split(";").map((key: string) => svc.addAccessKey(key));
    }

    // 找到当前地图卡片信息，获取其打开方式
    const currentGroup = mapGroups.value.find(g => g.mapId === mapId);
    const card = currentGroup?.card;
    if (!card) return;

    // 获取当前表格数据（匹配结果）
    const currentTableData = currentGroup?.allHits?.get(`${mapId}_${version}`) || [];
    // 按匹配分数排序
    const sortedTableData = [...currentTableData].sort((a, b) => (b.score || 0) - (a.score || 0));

    // 确定地图打开方式
    let mapopenway = vjmap.MapOpenWay.GeomRender; // 默认栅格
    let vectorStyle = false;

    if (card.curMapOpenway === '内存') {
      mapopenway = vjmap.MapOpenWay.Memory;
    } else if (card.curMapOpenway === '矢量') {
      vectorStyle = true;
    }

    // 创建地图
    if (currentMap.value) {
      if (currentMap.value._antPathAnimateLine) {
        currentMap.value._antPathAnimateLine.stopAnimation();
        delete currentMap.value._antPathAnimateLine;
      }
      currentMap.value.remove();
      currentMap.value = null;
    }
    const map = await createCadMap('map-view-container', svc, {
      mapid: mapId,
      version: version,
      mapopenway: mapopenway,
      vectorStyle: vectorStyle,
      darkMode: !app.lightTheme,
      isSlient: isFirstLoad
    });

    if (map) {
      currentMap.value = map;

      await map.onLoad();

      addMapSearchResultButton(map);

      // 先显示所有匹配项
      highlightAllSearchResults(sortedTableData, map);

      // 如果点击了具体行，则特别高亮该行
      if (row) {
        // 在地图加载完成后高亮显示点击的搜索结果
        highlightClickedSearchResult(row, map, isFirstLoad);
      }
      
      // 设置地图距离计算
      setupMapDistanceCalculation(map);
    }
  } catch (error) {
    console.error('显示地图失败:', error);
  }
};

// 高亮显示所有搜索结果
const highlightAllSearchResults = (results: SearchResult[], map: any) => {
  if (!results || results.length === 0 || !map) return;
  showMapSearchResult(map, results);
};

// 高亮显示点击的搜索结果
const highlightClickedSearchResult = (row: SearchResult, map: any, isFirstLoad: boolean = false) => {
  if (!row || !map) return;
  if (row.type == 5 && !isFirstLoad) {
    // 如果是图层名称
    map._curLayer = row.content;
    vjcommon.switchCadLayers(map, [{
      name: row.content,
      isOff: false
    }], false);
    map.fitMapBounds();
    if (map._antPathAnimateLine && !map._antPathAnimateLineHide) {
      map._antPathAnimateLine.stopAnimation();
      map.hideSource(map._antPathAnimateLine.sourceId);
      map._antPathAnimateLineHide = true;
    }
    return;
  }
  if (row.min_x == row.max_x && row.min_y == row.max_y) return;
  if (map._curLayer) {
    // 还原到默认图层
    delete map._curLayer;
    vjcommon.switchCadLayers(map, map.getService().getMapLayers(), false);
  }
  map.fitMapBounds(vjmap.GeoBounds.fromArray([row.min_x, row.min_y, row.max_x, row.max_y]), {
    padding: 150
  });
  if (map._antPathAnimateLine && map._antPathAnimateLineHide) {
    map._antPathAnimateLine.startAnimation();
    map.showSource(map._antPathAnimateLine.sourceId);
    map._antPathAnimateLineHide = false;
  }
};

// 对于已选择地图，高亮显示特定搜索结果
const highlightSearchResult = async (row: SearchResult) => {
  if (!currentMap.value) return;
  highlightClickedSearchResult(row, currentMap.value);
};

// 获取搜索结果并按地图分组
const fetchSearchResults = async (): Promise<void> => {
  if (!props.query) {
    mapGroups.value = [];
    totalCount.value = 0;
    loading.value = false;
    return;
  }

  loading.value = true;

  try {
    const svc = new vjmap.Service(app.serviceUrl, app.accessToken);
    if (app.curWorkspace) {
      svc.switchWorkspace(app.curWorkspace);
    }

    const params = buildSearchParams();
    const url = `${app.serviceUrl}/service/fullsearch/search`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'token': app.accessToken,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(params)
    });

    const data = await response.json();

    if (data && data.data) {
      // 处理原始分组数据
      mapVerGroups.value = Array.isArray(data.data) ? data.data as MapVerGroup[] : [];
      totalCount.value = data.total || 0;

      // 按mapId重新组织数据
      // 注意：这里有TypeScript类型检查问题，我们使用类型断言来解决
      const groupedByMapId = {} as Record<string, MapGroup>;

      // 存储每个版本的分数
      const versionScores = {} as Record<string, number>;

      mapVerGroups.value.forEach((verGroup: MapVerGroup) => {
        // 从map_ver中提取mapId和version
        const [mapId, version] = verGroup.map_ver.split('_v');

        if (!groupedByMapId[mapId]) {
          groupedByMapId[mapId] = {
            mapId,
            versions: [],
            hitCount: 0,
            hitTypeStats: {} as Record<string, number>,
            sampleHits: [],
            maxScore: 0, // 添加最高分字段
            versionScores: {} as Record<string, number>, // 添加版本分数字段
            allHits: new Map<string, SearchResult[]>() // 存储每个版本的所有命中结果
          };
        }

        // 添加版本
        if (version && !groupedByMapId[mapId].versions.includes(version)) {
          groupedByMapId[mapId].versions.push(version);
        }

        // 累计命中数
        groupedByMapId[mapId].hitCount += verGroup.count;

        // 存储当前版本的所有命中结果
        if (verGroup.hits && Array.isArray(verGroup.hits)) {
          const versionKey = `${mapId}_v${version}`;
          if (!groupedByMapId[mapId].allHits!.has(versionKey)) {
            groupedByMapId[mapId].allHits!.set(versionKey, []);
          }

          // 添加命中结果到对应版本
          groupedByMapId[mapId].allHits!.set(versionKey, [...verGroup.hits]);
        }

        // 计算各类型命中数统计和最高分
        if (verGroup.hits && Array.isArray(verGroup.hits)) {
          verGroup.hits.forEach(hit => {
            // 更新类型统计
            const typeKey = String(hit.type);
            if (!groupedByMapId[mapId].hitTypeStats[typeKey]) {
              groupedByMapId[mapId].hitTypeStats[typeKey] = 0;
            }
            groupedByMapId[mapId].hitTypeStats[typeKey]++;

            // 更新最高分
            if (hit.score && hit.score > groupedByMapId[mapId].maxScore) {
              groupedByMapId[mapId].maxScore = hit.score;
            }

            // 更新版本分数
            if (hit.score && hit.map_ver) {
              const [_, hitVersion] = hit.map_ver.split('_v');
              if (hitVersion) {
                // 如果版本尚未记录分数或当前分数更高，则更新
                if (!groupedByMapId[mapId].versionScores[hitVersion] ||
                  hit.score > groupedByMapId[mapId].versionScores[hitVersion]) {
                  groupedByMapId[mapId].versionScores[hitVersion] = hit.score;
                }
              }
            }

            // 收集样本结果
            if (groupedByMapId[mapId].sampleHits.length < 5) {
              groupedByMapId[mapId].sampleHits.push(hit);
            }
          });
        }
      });

      // 转换为数组并获取地图卡片信息
      const groups = Object.values(groupedByMapId);

      // 添加地图卡片信息
      for (const group of groups) {
        group.card = processCardInfo(group.mapId, group.versionScores);
      }

      // 按最高分数排序
      mapGroups.value = groups.sort((a, b) => {
        // 首先按最高分数排序
        if (b.maxScore !== a.maxScore) {
          return b.maxScore - a.maxScore;
        }
        // 如果分数相同，则按匹配数量排序
        return b.hitCount - a.hitCount;
      });

      // 默认选中第一个
      if (mapGroups.value.length > 0) {
        nextTick(() => {
          selectMapGroup(mapGroups.value[0], true);
        });
      }
    } else {
      mapGroups.value = [];
      totalCount.value = 0;
    }
  } catch (error) {
    console.error('搜索出错:', error);
    mapGroups.value = [];
    totalCount.value = 0;
  } finally {
    loading.value = false;
  }
};

// 在组件卸载前清理地图实例
onBeforeUnmount(() => {
  if (currentMap.value) {
    currentMap.value.remove();
    currentMap.value = null;
  }
});

// 监听搜索条件变化
watchEffect(() => {
  currentPage.value = 1;
  selectedMapGroup.value = null;
  selectedMapData.value = null;
  fetchSearchResults();
});


// 在新窗口中打开地图
const openMapInNewWindow = (item: any) => {
  if (!item || !item.url) return;
  const url = localePath(item.url());
  if (url) {
    const currentUrl = window.location.href;
    // 如果currentUrl最后一个字符是/，则去掉/
    const formattedCurrentUrl = currentUrl.endsWith('/') ? currentUrl.slice(0, -1) : currentUrl;
    const newUrl = formattedCurrentUrl + url;
    window.open(newUrl, '_blank');
  }
};

// 获取并处理地图卡片信息
const processCardInfo = (mapId: string, versionScores: Record<string, number>) => {
  const infos = app.mapInfos as Record<string, any>;
  if (!infos[mapId]) return null;

  let item: any = {};
  item.mapId = mapId;

  // 先获取所有版本信息
  item.allVersions = infos[mapId].slice();

  // 添加版本分数
  item.versionScores = versionScores;

  // 如果有分数信息，找出最高分的版本
  let highestScoreVersion = null;
  let highestScore = 0;

  for (const version in versionScores) {
    const score = versionScores[version];
    if (score > highestScore) {
      highestScore = score;
      highestScoreVersion = 'v' + version; // 添加v前缀与版本格式匹配
    }
  }

  // 按分数排序所有版本（有分数的在前面，从高到低）
  item.versions = item.allVersions.sort((a: any, b: any) => {
    // 提取版本号，去掉v前缀
    const aVersion = a.version.substring(1);
    const bVersion = b.version.substring(1);

    // 获取分数，如果没有则为-1
    const aScore = versionScores[aVersion] !== undefined ? versionScores[aVersion] : -1;
    const bScore = versionScores[bVersion] !== undefined ? versionScores[bVersion] : -1;

    // 首先按是否有分数排序
    if (aScore >= 0 && bScore < 0) return -1;
    if (aScore < 0 && bScore >= 0) return 1;

    // 然后按分数从高到低排序
    if (aScore !== bScore) return bScore - aScore;

    // 如果分数相同或都没有分数，按版本号从高到低排序
    return +bVersion - +aVersion;
  });

  // 选择要显示的版本：优先使用最高分的版本，如果没有则使用最新版本
  let versionToShow = highestScoreVersion ?
    item.versions.find((v: any) => v.version === highestScoreVersion) :
    item.versions[0];

  // 如果没有找到最高分版本对应的信息，则使用第一个版本（已按分数排序）
  if (!versionToShow) {
    versionToShow = item.versions[0];
  }

  const svc = new vjmap.Service(app.serviceUrl, app.accessToken);
  if (app.curWorkspace) {
    svc.switchWorkspace(app.curWorkspace);
  }

  // 设置基本信息
  item.curVersion = versionToShow.version;
  item.curGeom = versionToShow.geom;
  item.curStatus = versionToShow.status;
  item.curImgUrl = svc.thumbnailUrl(mapId, versionToShow.version, 200, 200);
  item.curUploadname = versionToShow.uploadname;
  item.curMtime = versionToShow.mtime;
  item.curErrMsg = versionToShow.errmsg;
  item.key = mapId + "_" + versionToShow.version;
  item.mapdependencies = versionToShow.mapdependencies;
  item.maptype = versionToShow.maptype ?? '';
  item.ismap3d = versionToShow.ismap3d ?? false;
  item.passwordProtection = versionToShow.passwordProtection === true ? true : false;
  item.curMapOpenway = item.curGeom ? '栅格' : '内存';

  // 添加setVersion方法
  item.setVersion = function (ver: string) {
    let findVer = this.versions.find((v: any) => v.version == ver);
    if (!findVer) return;

    this.curVersion = findVer.version; // 版本号
    this.curGeom = findVer.geom; // 几何渲染打开
    this.curStatus = findVer.status; // 状态 working(正在处理), finish(处理完成), error(处理错误)
    this.curImgUrl = svc.thumbnailUrl(this.mapId, this.curVersion, 200, 200); // 图片地址
    this.curUploadname = findVer.uploadname; // 上传文件名
    this.curMtime = findVer.mtime; // 最近修改时间
    this.curErrMsg = findVer.errmsg // 如有错误，错误内容
    this.key = this.mapId + "_" + this.curVersion;
    this.mapdependencies = findVer.mapdependencies;//地图依赖
    this.maptype = findVer.maptype ?? ''; // 地图类型
    this.ismap3d = findVer.ismap3d ?? false; // 是否是3d地图
    this.passwordProtection = findVer.passwordProtection === true ? true : false; // 是否有密码保护

    this.curMapOpenway = this.curGeom ? '栅格' : '内存'; //  打开方式
  };

  // 添加url方法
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
  };

  // 添加getMapdependenciesContent方法
  item.getMapdependenciesContent = function () {
    if (!this.mapdependencies) return '';

    let content = this.mapdependencies.split('||').map((item: string) => {
      return `<a href="#/upload?mapid=${item}" target="_blank" class="a_update_map">${item}</a>     <a href="#/map/${item}" target="_blank" class="a_update_map">在线绘制更新</a>`
    });

    return `<div style="background:#E9FFE9">当所依赖的图形更新时,<br/>打开协同图形会自动更新至最新版本!<br/>所依赖的图形名称为(点击图名称进行上传更新):<br/>或者点击在线更新，在绘图工具里绘制图形，点击最下面的保存更新图形<br/>${content.join('<br/>')}</div>`;
  };


  return item;
};

onUnmounted(() => {
  if (currentMap.value) {
    if (currentMap.value._antPathAnimateLine) {
      currentMap.value._antPathAnimateLine.stopAnimation();
      delete currentMap.value._antPathAnimateLine;
    }
  }
})

// 计算所有搜索结果到地图中心的距离
const updateDistances = () => {
  if (!currentMap.value || !selectedMapGroup.value || !selectedVersion.value) return;
  
  // 获取当前地图中心点坐标（地图坐标系）
  const centerPoint = currentMap.value.fromLngLat(currentMap.value.getCenter());
  
  // 获取当前选中地图的搜索结果
  const currentGroup = mapGroups.value.find(g => g.mapId === selectedMapGroup.value);
  if (!currentGroup || !currentGroup.allHits) return;
  
  // 获取当前版本的结果
  const versionKey = `${selectedMapGroup.value}_${selectedVersion.value}`;
  const results = currentGroup.allHits.get(versionKey) || [];
  
  // 更新每个结果的距离信息
  results.forEach(item => {
    if (item.min_x !== undefined && item.min_y !== undefined && 
        item.max_x !== undefined && item.max_y !== undefined) {
      // 计算矩形中心点
      const itemCenterX = (item.min_x + item.max_x) / 2;
      const itemCenterY = (item.min_y + item.max_y) / 2;
      
      // 计算与当前地图中心点的距离
      const dx = centerPoint[0] - itemCenterX;
      const dy = centerPoint[1] - itemCenterY;
      item.distance = Math.sqrt(dx * dx + dy * dy);
    } else {
      item.distance = Infinity; // 如果没有坐标信息，则距离为无穷大
    }
    // 重置参照点标记
    item.isDistanceRef = false;
  });
};

// 以指定项为参照点计算距离并排序
const sortByDistance = (referenceItem: SearchResult, group: MapGroup) => {
  if (!group.allHits || !group.card || !group.card.curVersion) return;
  
  // 清除之前的排序状态
  sortBy.value = 'distance';
  sortOrder.value = 'ascending';
  
  // 获取当前版本的所有结果
  const versionKey = `${group.mapId}_${group.card.curVersion}`;
  const results = group.allHits.get(versionKey) || [];
  
  // 重置所有项的参照点标记
  results.forEach(item => {
    item.isDistanceRef = false;
  });
  
  // 标记当前项为参照点
  referenceItem.isDistanceRef = true;
  
  // 如果参照项没有坐标，则无法计算距离
  if (referenceItem.min_x === undefined || referenceItem.min_y === undefined || 
      referenceItem.max_x === undefined || referenceItem.max_y === undefined) {
    return;
  }
  
  // 计算参照点的中心坐标
  const refCenterX = (referenceItem.min_x + referenceItem.max_x) / 2;
  const refCenterY = (referenceItem.min_y + referenceItem.max_y) / 2;
  
  // 为每个项计算到参照点的距离
  results.forEach(item => {
    if (item === referenceItem) {
      item.distance = -1; // 参照点距离设为-1,确保排在最前面
    } else if (item.min_x !== undefined && item.min_y !== undefined && 
               item.max_x !== undefined && item.max_y !== undefined) {
      // 计算项的中心点
      const itemCenterX = (item.min_x + item.max_x) / 2;
      const itemCenterY = (item.min_y + item.max_y) / 2;
      
      // 计算与参照点的距离
      const dx = refCenterX - itemCenterX;
      const dy = refCenterY - itemCenterY;
      item.distance = Math.sqrt(dx * dx + dy * dy);
    } else {
      item.distance = Infinity; // 无坐标信息则距离为无穷大
    }
  });
};

// 在地图加载或移动时更新距离
const setupMapDistanceCalculation = (map: any) => {
  if (!map) return;
  
  // 地图移动结束时更新距离
  map.on('moveend', () => {
    updateDistances();
  });
  
  // 初始化距离
  updateDistances();
};
</script>

<style scoped>
.search-result-layout {
  width: 100%;
  height: calc(100vh - 108px);
  /* 微调高度 */
  display: flex;
  flex-direction: column;
  overflow: hidden;
  position: relative;
  margin-top: 5px;
  /* 微调顶部边距 */
}

.search-result-container {
  display: flex;
  width: 100%;
  height: 100%;
  overflow: hidden;
  position: relative;
}

.search-result-left {
  width: 50%;
  height: 100%;
  overflow: auto;
  border-right: 1px solid var(--el-border-color-light);
  padding: 0 10px;
  box-sizing: border-box;
}

.search-result-right {
  width: 50%;
  height: 100%;
  display: flex;
  overflow: hidden;
  /* 确保右侧不出现滚动条 */
  position: relative;
}

.loading-container,
.empty-result {
  padding: 20px;
  height: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
}

.result-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin: 0 0 10px 0;
  padding: 8px;
  background-color: var(--el-fill-color-light);
  border-radius: 4px;
  position: sticky;
  top: 0;
  z-index: 1;
}

.result-stats {
  font-size: 14px;
  font-weight: bold;
  color: var(--el-text-color-primary);
  display: flex;
  align-items: center;
  gap: 5px;
}

.highlight-number {
  color: var(--el-color-primary);
  font-size: 16px;
  font-weight: 700;
  background-color: var(--el-color-primary-light-9);
  padding: 2px 8px;
  border-radius: 12px;
  display: inline-block;
  min-width: 30px;
  text-align: center;
}

.results-panel {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.map-group-list {
  flex: 1;
  overflow-y: auto;
  padding-right: 4px;
  /* 增加右侧边距，避免滚动条紧贴右侧内容 */
}

.map-group-item {
  display: flex;
  margin-bottom: 16px;
  padding: 12px;
  border-radius: 8px;
  border: 1px solid var(--el-border-color);
  transition: all 0.3s ease;
  cursor: pointer;
}

.map-group-item:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.map-group-item.active {
  border-color: var(--el-color-primary);
  background-color: var(--el-color-primary-light-9);
}

.map-card-wrapper {
  width: 220px;
  margin-right: 15px;
}

.map-image-container {
  cursor: pointer;
  transition: all 0.2s ease;
}

.map-image-container:hover {
  opacity: 0.9;
}

/* 匹配 MapCard 的样式 */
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
}

.operation {
  display: flex;
  height: 40px;
  flex-direction: row;
  align-items: center;
  justify-content: space-around;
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
  top: 3px;
}

.map-lock {
  position: absolute;
  left: 68px;
  top: 68px;
}

.map-aichat {
  position: absolute;
  left: 2px;
  top: 2px;
}

.card-item {
  position: relative;
}

/* 增加点击样式 */
.hit-stats {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  pointer-events: auto;
  /* 让命中统计区域可点击 */
  cursor: pointer;
  /* 添加指针样式 */
}

.hit-details {
  pointer-events: auto;
  /* 恢复表格部分的点击事件 */
  margin-top: 0;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
}

.hit-table-title {
  margin: 0 0 8px 0;
  font-size: 14px;
  font-weight: 500;
  color: var(--el-text-color-primary);
  display: flex;
  align-items: center;
  gap: 3px;
}

.content-cell {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 240px;
}

.highlight-keyword {
  background-color: #ffeaa7;
  color: #d35400;
  font-weight: bold;
  padding: 0 2px;
  border-radius: 2px;
}

/* 右侧地图区域样式 */
.map-placeholder {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  overflow: hidden;
  /* 确保地图占位符不出现滚动条 */
}

.map-container {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  overflow: hidden;
  /* 确保地图容器不出现滚动条 */
}

.map-view {
  width: 100%;
  height: 100%;
  background-color: #022B4F;
  overflow: hidden;
  /* 确保地图视图不出现滚动条 */
}

/* 响应式样式 */
@media (max-width: 1200px) {
  .map-group-item {
    flex-direction: column;
  }

  .map-card-wrapper {
    width: 100%;
    margin-right: 0;
    margin-bottom: 10px;
  }

  .card-image,
  .card-image-lock,
  .card-image-placeholder {
    width: 100%;
  }
}
</style>