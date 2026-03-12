<template>
   <el-row :gutter="0">
      <el-col>
        <div style="display: flex; align-items: center; width: 100%; gap: 15px; flex-wrap: wrap;">
          <div style="flex-shrink: 0;">
            <el-radio-group v-model="mapType" >
             <el-radio-button value="mapAll" @click="radioButtonClick('mapAll')">{{ t('main.mapAll') }}{{countMap.all}}</el-radio-button>
             <el-radio-button value="mapSys" @click="radioButtonClick('mapSys')">{{ t('main.mapSys') }}{{countMap.sys}}</el-radio-button>
             <el-radio-button value="mapSelf" @click="radioButtonClick('mapSelf')">{{ t('main.mapSelf') }}{{countMap.self}}</el-radio-button>
            </el-radio-group>
          </div>
          <div style="flex: 1; min-width: 350px; position: relative;">
            <div class="search-container">
              <el-input
                v-model="searchText"
                :placeholder="t('main.searchPlaceholder')"
                :prefix-icon="Search"
                clearable
                class="search-input"
                @keyup.enter="performSearch"
                @input="handleSearchInput"
                @clear="handleClear"
              >
                <template #append>
                  <div class="search-action-buttons">
                    <el-button type="primary" class="search-button" @click="performSearch">{{ t('main.searchFull') }}</el-button>
                    <el-dropdown trigger="click" @command="handleFilterCommand">
                      <el-button :icon="Filter" class="filter-button" />
                      <template #dropdown>
                        <el-dropdown-menu>
                          <el-dropdown-item command="showFilter">{{ t('main.filterAdvanced') }}</el-dropdown-item>
                          <el-dropdown-item command="clearFilters" divided>{{ t('main.filterClear') }}</el-dropdown-item>
                          <el-dropdown-item command="fullSearchSync" divided>{{ t('main.filterSync') }}</el-dropdown-item>
                        </el-dropdown-menu>
                      </template>
                    </el-dropdown>
                  </div>
                </template>
              </el-input>
            </div>
            <div 
              v-if="showSuggestions && searchSuggestions.length > 0" 
              class="search-suggestions"
              @click.stop
            >
              <ul>
                <li
                  v-for="(suggestion, index) in searchSuggestions"
                  :key="index"
                  @click="selectSuggestion(suggestion)"
                  class="suggestion-item"
                >
                  {{ suggestion }}
                </li>
              </ul>
            </div>
          </div>
          <div class="action-buttons">
            <el-button type="success" round size="large" @click="router.push(localePath('/upload'))">{{ t('main.upload') }}</el-button>
            <el-button v-if="app.showAiChatButton" color="#409EFF" round size="large" style="color: white" @click="aiChatMap">{{ t('main.aiChat') }}</el-button>
            <el-button v-if="app.showAiDrawButton" color="#009DC4" round size="large" style="color: white" onclick="window.open('./app/aidraw.html','_blank')">{{ t('main.aiDraw') }}</el-button>
            <el-tooltip :content="t('main.refreshMaps')" placement="bottom">
              <el-button :icon="Refresh" circle @click="app.getMapInfos"></el-button>
            </el-tooltip>
            <el-tooltip :content="t('main.createCooperative')" placement="bottom">
              <el-button :icon="Connection" circle @click="router.push(localePath('/cooperative'))"></el-button>
            </el-tooltip>
          </div>
        </div>
      </el-col>
   </el-row>
   
   <filter-panel
     v-if="showFilterPanel"
     :initial-filter="filterParams"
     @update:filter="handleFilterUpdate"
     @close="showFilterPanel = false"
   />
   
   <div class="mainWarpper">
       <map-card v-if="!showSearchResults" :options="mapCardOpts" @map-count-change="mapCountChange"></map-card>
       <search-result-view v-else
         :query="searchText"
         :map-ver="filterParams.mapVer"
         :doc-type="filterParams.type.join(',')"
         :bounding-box="filterParams.boundingBox"
         :time-range="filterParams.timeRange"
         :limit="filterParams.limit"
       />
   </div>
</template>

<script setup lang="ts">

import { reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useLocalePath } from '~/composables/useLocalePath'
import { onMounted, onBeforeUnmount } from 'vue';
import { useAppStore } from '~/store/app'
import { Refresh, Connection, Search, Filter } from '@element-plus/icons-vue'
import MapCard from '~/views/MapCardGroup/MapCard.vue'
import SearchResultView from '~/views/SearchResult/SearchResultView.vue'
import FilterPanel from '~/views/SearchResult/FilterPanel.vue'
import { debounce } from 'lodash-es'
import vjmap from 'vjmap'
import { ElMessage } from 'element-plus'
const app = useAppStore();

// 地图类型变量 (mapAll | mapSys | mapSelf)
const mapType = ref<'mapAll' | 'mapSys' | 'mapSelf'>(
  ['mapAll', 'mapSys', 'mapSelf'].includes(app.mapCardState?.mapType || '') ? (app.mapCardState!.mapType as 'mapAll' | 'mapSys' | 'mapSelf') : 'mapAll'
);
const searchText = ref('');
const showFilterPanel = ref(false);
const showSearchResults = ref(false);
const searchSuggestions = ref<string[]>([]);
const showSuggestions = ref(false);

// 过滤参数
const filterParams = reactive({
  mapVer: '',
  type: [] as string[],
  boundingBox: '',
  timeRange: '',
  limit: 1000
});

const router = useRouter();
const { t } = useI18n();
const { localePath } = useLocalePath();
const mapCardOpts = reactive({
   mapType
});

// 监听地图类型变化
watch(mapType, (value) => {
  if (app.mapCardState) {
    app.mapCardState.mapType = value;
  }
  
  // 如果切换了地图类型，清除搜索和过滤
  if (showSearchResults.value) {
    clearSearch();
  }
});

// 监听搜索文本变化，当为空时显示map-card
watch(searchText, (value) => {
  if (!value.trim()) {
    showSearchResults.value = false;
  }
});

const countMap = reactive({
   all: '',
   sys: '',
   self: ''
})

onMounted(async () => {
   app.setCurMapIdVer('');
   await app.getServerConfig();
   await app.getMapInfos();
   // 确保初始时显示地图卡片
   showSearchResults.value = false;
   
   // 添加全局点击事件监听器，用于关闭搜索建议
   document.addEventListener('click', closeSuggestions);
})

onBeforeUnmount(() => {
  // 移除全局点击事件监听器
  document.removeEventListener('click', closeSuggestions);
})

// 关闭搜索建议
const closeSuggestions = () => {
  showSuggestions.value = false;
};

// 处理过滤下拉菜单命令
const handleFilterCommand = async (command: string) => {
  if (command === 'showFilter') {
    showFilterPanel.value = true;
  } else if (command === 'clearFilters') {
    Object.keys(filterParams).forEach(key => {
      if (key === 'mapVer' || key === 'type'  || 
          key === 'boundingBox' || key === 'timeRange') {
        if (key === 'type') {
          filterParams[key] = [];
        } else {
          filterParams[key] = '';
        }
      }
    });
    if (showSearchResults.value && searchText.value) {
      performSearch();
    }
  } else if (command === 'fullSearchSync') {
    const url = `${app.serviceUrl}/service/fullsearch/sync?token=${app.accessToken}`;
    await fetch(url, {
      method: 'GET',
      headers: {
        'token': app.accessToken,
        'Content-Type': 'application/json'
      }
    });
    ElMessage({
        message: t('common.fullSearchSyncSuccess'),
        type: 'success',
    })  
  }
};

// 处理过滤更新
const handleFilterUpdate = (newFilters: typeof filterParams) => {
  Object.assign(filterParams, newFilters);
  // 兼容字符串传入的情况
  if (typeof filterParams.type === 'string') {
    filterParams.type = (filterParams.type as string) ? (filterParams.type as string).split(',') : [];
  }
  if (showSearchResults.value && searchText.value) {
    performSearch();
  }
};

// 执行搜索
const performSearch = () => {
  // 如果搜索内容为空，则显示地图卡片
  if (!searchText.value.trim()) {
    showSearchResults.value = false;
    showSuggestions.value = false;
    return;
  }
  
  // 有搜索内容时，显示搜索结果
  showSearchResults.value = true;
  showSuggestions.value = false;
};

// 清除搜索
const clearSearch = () => {
  searchText.value = '';
  showSearchResults.value = false;
  showSuggestions.value = false;
  Object.keys(filterParams).forEach(key => {
    if (key === 'mapVer' || key === 'type'  || 
        key === 'boundingBox' || key === 'timeRange') {
      if (key === 'type') {
        filterParams[key] = [];
      } else {
        filterParams[key] = '';
      }
    }
  });
};

// 选择建议
const selectSuggestion = (suggestion: string) => {
  // 如果搜索文本包含空格，只替换最后一个词
  if (searchText.value.includes(' ')) {
    const words = searchText.value.split(' ');
    words[words.length - 1] = suggestion;
    searchText.value = words.join(' ');
  } else {
    searchText.value = suggestion;
  }
  showSuggestions.value = false;
  performSearch();
};

// 处理搜索输入（带防抖）
const handleSearchInput = debounce(async () => {
  // 当输入框为空时，显示地图卡片
  if (!searchText.value.trim()) {
    showSearchResults.value = false;
    showSuggestions.value = false;
    return;
  }
  
  // 获取最后一个词（如果有空格的话）
  let searchTerm = searchText.value.trim();
  if (searchTerm.includes(' ')) {
    const words = searchTerm.split(' ');
    searchTerm = words[words.length - 1];
  }
  
  if (searchTerm.length < 1) {
    showSuggestions.value = false;
    return;
  }
  
  try {
    const svc = new vjmap.Service(app.serviceUrl, app.accessToken);
    if (app.curWorkspace) {
      svc.switchWorkspace(app.curWorkspace);
    }
    
    // 构建查询参数
    const params: Record<string, string | number> = {
      prefix: searchTerm,
      limit: 50,
      workspace: app.curWorkspace
    };
    
    if (filterParams.mapVer) params.map_ver = filterParams.mapVer;
    if (filterParams.type && filterParams.type.length > 0) params.type = filterParams.type.join(',');
   
    
    const queryString = Object.entries(params)
      .map(([key, value]) => `${key}=${encodeURIComponent(String(value))}`)
      .join('&');
    
    const url = `${app.serviceUrl}/service/fullsearch/suggestions?${queryString}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'token': app.accessToken,
        'Content-Type': 'application/json'
      }
    });
    
    const data = await response.json();
    
    if (data && data.data && Array.isArray(data.data)) {
      searchSuggestions.value = data.data;
      showSuggestions.value = data.data.length > 0;
    } else {
      searchSuggestions.value = [];
      showSuggestions.value = false;
    }
  } catch (error) {
    console.error('获取搜索建议失败:', error);
    searchSuggestions.value = [];
    showSuggestions.value = false;
  }
}, 300);

const mapCountChange = (prop: string, value: number) => {
   countMap.all = '';
   countMap.sys = '';
   countMap.self = '';
   if (prop == 'mapAll') {
      countMap.all = `(${value})`
   } else if (prop == 'mapSys') {
      countMap.sys = `(${value})`
   } else if (prop == 'mapSelf') {
      countMap.self = `(${value})`
   }
}

// 处理清除按钮点击
const handleClear = () => {
  searchText.value = '';
  showSearchResults.value = false;
  showSuggestions.value = false;
};

// 处理单选按钮点击
const radioButtonClick = (value: string) => {
  // 即使值没有改变，也强制执行与mapType监听相同的逻辑
  if (app.mapCardState) {
    app.mapCardState.mapType = value;
  }
  
  if (showSearchResults.value) {
    clearSearch();
  }
};


const aiChatMap = () => {
  let url = app.serviceUrl.replace("api/v1", "") + "_mapviewer?";
  let param: Record<string, any> = {};
  param["render"] = 1; // 默认几何栅格

  param["mapid"] = 'ns_temp_1440_empty_map'; // 空白图
  param["version"] = "v1";

  param["light"] = app.lightTheme;

  param["title"] = `${t('common.productName')}-${t('main.aiChat')}`;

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
</script>

<style scoped>
 .mainWarpper {
    display: flex;
    width: 100%;
 }

 .el-col {
   display: flex;
   justify-content: start; 
   align-items: center; 
   padding: 10px;
   border-bottom: 1px solid var(--el-border-color-base);
 }
 
 .search-container {
   display: flex;
   width: 100%;
   position: relative;
 }

 .search-input {
   flex: 1;
 }
 
 /* 添加搜索操作按钮的样式 */
 .search-action-buttons {
   display: flex;
   align-items: center;
 }
 
 /* 确保附加组件不会挤压输入框 */
 :deep(.el-input-group__append) {
   display: flex;
   padding: 0;
 }
 
 /* 设置两个按钮的样式 */
 .search-action-buttons .el-button {
   margin: 0;
   border-radius: 0;
   height: 32px;
 }
 
 /* 搜索按钮样式优化 */
 .search-action-buttons .search-button {
   background: linear-gradient(135deg, #409EFF, #0056b3);
   font-weight: bold;
   color: white;
   border: none;
   box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
   transition: all 0.3s ease;
 }
 
 .search-action-buttons .search-button:hover {
   background: linear-gradient(135deg, #66b1ff, #0069d9);
   box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
   transform: translateY(-1px);
   color: white;
 }
 
 .search-action-buttons .search-button:active {
   transform: translateY(1px);
   box-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
 }
 
 /* 第一个按钮左边界不要圆角 */
 .search-action-buttons .el-button:first-child {
   border-top-left-radius: 0;
   border-bottom-left-radius: 0;
 }
 
 /* 最后一个按钮右边界要圆角 */
 .search-action-buttons .filter-button {
   border-top-right-radius: 4px;
   border-bottom-right-radius: 4px;
   border-left: 1px solid var(--el-button-border-color);
   transition: all 0.3s ease;
 }
 
 .search-action-buttons .filter-button:hover {
   background-color: #f2f6fc;
   color: #409EFF;
   box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
   transform: translateY(-1px);
 }
 
 .search-action-buttons .filter-button:active {
   transform: translateY(1px);
   box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
 }
 
 /* 修复下拉菜单样式 */
 .search-action-buttons .el-dropdown {
   display: flex;
 }
 
 .action-buttons {
   display: flex;
   flex-shrink: 0;
   align-items: center;
   gap: 10px;
   flex-wrap: wrap;
 }
 
 .search-suggestions {
   position: absolute;
   width: 100%;
   background: white;
   border: 1px solid var(--el-border-color-light);
   border-radius: 4px;
   box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
   z-index: 100;
   max-height: 300px;
   overflow-y: auto;
   top: 100%;
   left: 0;
 }
 
 .search-suggestions ul {
   list-style: none;
   padding: 0;
   margin: 0;
 }
 
 .suggestion-item {
   padding: 8px 15px;
   cursor: pointer;
   transition: background-color 0.3s;
 }
 
 .suggestion-item:hover {
   background-color: var(--el-fill-color-light);
 }

 @media (max-width: 900px) {
   .action-buttons {
     margin-top: 10px;
     width: 100%;
     justify-content: flex-start;
   }
 }
</style>