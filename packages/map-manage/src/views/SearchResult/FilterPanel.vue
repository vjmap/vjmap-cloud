<template>
  <div class="filter-panel">
    <el-form :model="filterForm" label-width="70px" size="small" class="compact-form">
      <el-row :gutter="10">
        <el-col :xs="24" :sm="12" :md="7" :lg="6">
          <el-form-item :label="t('filterPanel.mapVer')">
            <el-input
              v-model="filterForm.mapVer"
              :placeholder="t('filterPanel.mapVerPlaceholder')"
              clearable
              style="width: 100%"
            >
            <template #prepend>
                <el-tooltip :content="t('filterPanel.selectMapTip')" placement="top">
                  <el-button @click="selectMap" style="width: 40px;">{{ t('filterPanel.select') }}</el-button>
                </el-tooltip>
              </template>
            </el-input>
          </el-form-item>
        </el-col>
        <el-col :xs="24" :sm="12" :md="4" :lg="4">
          <el-form-item :label="t('filterPanel.type')">
            <el-select
              v-model="filterForm.type"
              :placeholder="t('filterPanel.typePlaceholder')"
              clearable
              multiple
              collapse-tags
              collapse-tags-tooltip
              style="width: 100%"
            >
              <el-option
                v-for="item in typeOptions"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :xs="24" :sm="12" :md="3" :lg="3">
          <el-form-item :label="t('filterPanel.time')">
            <el-input
              v-model="filterForm.timeRange"
              :placeholder="t('filterPanel.timePlaceholder')"
              clearable
              style="width: 100%"
            />
          </el-form-item>
        </el-col>
        <el-col :xs="24" :sm="12" :md="4" :lg="4">
          <el-form-item :label="t('filterPanel.bounds')">
            <el-input v-model="filterForm.boundingBox" :placeholder="t('filterPanel.boundsPlaceholder')" clearable>
              <template #prepend>
                <el-tooltip :content="t('filterPanel.selectBoundsTip')" placement="top">
                  <el-button @click="selectBounds" style="width: 40px;">{{ t('filterPanel.select') }}</el-button>
                </el-tooltip>
              </template>
            </el-input>
          </el-form-item>
        </el-col>
        <el-col :xs="24" :sm="12" :md="3" :lg="3">
          <el-form-item :label="t('filterPanel.limit')">
            <el-input-number
              v-model="filterForm.limit"
              :min="1"
              :max="10000"
              :step="100"
              style="width: 100%"
              :placeholder="t('filterPanel.limitPlaceholder')"
            />
          </el-form-item>
        </el-col>
        <el-col :xs="24" :sm="24" :md="3" :lg="2" class="action-col">
          <div class="filter-actions">
            <el-button type="primary" size="small" @click="applyFilter">{{ t('filterPanel.apply') }}</el-button>
            <el-button size="small" @click="resetFilter">{{ t('filterPanel.reset') }}</el-button>
            <el-button type="warning" size="small" @click="emits('close')">{{ t('filterPanel.close') }}</el-button>
          </div>
        </el-col>
      </el-row>
    </el-form>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, watch, computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAppStore } from '~/store/app'
import { dialog } from '~/lib/dialog';
import SelectMapDlg from '~/views/Dialog/SelectMapDlg.vue';
import SelectMapBounds from '../Dialog/SelectMapBounds.vue';
import vjmap from "vjmap"

const { t } = useI18n()
interface FilterOptions {
  mapVer: string;
  type: string[];
  boundingBox: string;
  timeRange: string;
  limit: number;
}

interface OptionItem {
  label: string;
  value: string;
}

const props = defineProps({
  initialFilter: {
    type: Object as () => FilterOptions,
    default: () => ({
      mapVer: '',
      type: [],
      boundingBox: '',
      timeRange: '',
      limit: 1000
    })
  }
})

const emits = defineEmits(['update:filter', 'close'])

const app = useAppStore()

const typeOptions = computed<OptionItem[]>(() => [
  { label: `${t('searchResult.type1')} (1)`, value: '1' },
  { label: `${t('searchResult.type2')} (2)`, value: '2' },
  { label: `${t('searchResult.type3')} (3)`, value: '3' },
  { label: `${t('searchResult.type4')} (4)`, value: '4' },
  { label: `${t('searchResult.type5')} (5)`, value: '5' },
  { label: `${t('searchResult.type6')} (6)`, value: '6' },
  { label: `${t('searchResult.type7')} (7)`, value: '7' },
  { label: `${t('searchResult.type8')} (8)`, value: '8' },
  { label: `${t('searchResult.type9')} (9)`, value: '9' }
])

// 表单数据
const filterForm = reactive<FilterOptions>({
  mapVer: '',
  type: [],
  boundingBox: '',
  timeRange: '',
  limit: 1000
});

// 应用过滤
const applyFilter = (): void => {
  emits('update:filter', { ...filterForm });
};

// 重置过滤
const resetFilter = (): void => {
  filterForm.mapVer = '';
  filterForm.type = [];
  filterForm.boundingBox = '';
  filterForm.timeRange = '';
  filterForm.limit = 1000;
  emits('update:filter', { ...filterForm });
};

// 监听初始过滤器变化
watch(() => props.initialFilter, (newVal) => {
  if (newVal) {
    Object.assign(filterForm, newVal);
  }
}, { deep: true, immediate: true });

const selectMap = async () => {
  const res = await dialog({
    is: SelectMapDlg,
    props: {
      showFooterButton: true,
      dialogify: {
        width: '870px',
        title: t('filterPanel.selectMapTitle')
      }
    },
    showBtn: false,
  });
  if (res && res.cancel) return;
  if (filterForm.mapVer) {
    filterForm.mapVer += ","
  }
  filterForm.mapVer += res.mapid + "_" + res.version;
}

const selectBounds = async () => {
  const res = await dialog({
    is: SelectMapDlg,
    props: {
      showFooterButton: true,
      dialogify: {
        width: '870px',
        title: t('filterPanel.selectMapTitle')
      }
    },
    showBtn: false,
  });
  if (res && res.cancel) return;
  let svc = new vjmap.Service(app.serviceUrl, app.accessToken);
  if (app.curWorkspace) {
      svc.switchWorkspace(app.curWorkspace);
  }
  if (app.accessKey) {
      app.accessKey.split(";").map((key: string) => svc.addAccessKey(key));
  }
  const res2 = await dialog({
    is: SelectMapBounds,
    props: {
      showFooterButton: true,
      dialogify: {
        width: '800px',
        title: t('filterPanel.selectBoundsTitle')
      },
      svc,
      openMapParams: res
    },
    showBtn: false,
  });
  if (res2 && res2.cancel) return;
  if(res2.bounds) filterForm.boundingBox = res2.bounds
}
</script>

<style scoped>
.filter-panel {
  background-color: var(--el-fill-color-light);
  border-radius: 8px;
  padding: 5px;
  margin-bottom: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
}

.filter-actions {
  display: flex;
  flex-wrap: nowrap;
  gap: 8px;
  height: 100%;
  align-items: flex-start;
  justify-content: flex-start;
  margin-top: 0;
}

.action-col {
  display: flex;
  align-items: flex-start;
  justify-content: flex-start;
}

.compact-form :deep(.el-form-item) {
  margin-bottom: 10px;
}

@media (max-width: 768px) {
  .filter-panel {
    padding: 10px;
  }
  
  :deep(.el-form-item__label) {
    float: none;
    display: block;
    text-align: left;
    padding: 0 0 8px;
  }
  
  :deep(.el-form-item__content) {
    margin-left: 0 !important;
  }
  
  .filter-actions {
    flex-wrap: nowrap;
    padding-top: 5px;
  }
}
</style> 