<template>
    <el-form-item :label="t('selectLngLat.coordSystem')" >
            <el-radio-group v-model="crs" style="display: flex; gap: 10px;">
                <el-radio :value="54">{{ t('selectLngLat.beijing54') }}</el-radio>
                <el-radio :value="80">{{ t('selectLngLat.xian80') }}</el-radio>
                <el-radio :value="2000">{{ t('selectLngLat.china2000') }}</el-radio>
            </el-radio-group>
     </el-form-item>
     <div id="webmap_container">
    </div>
    <div class="dialog-footer">
        <el-button @click="close">{{ t('common.cancel') }}</el-button>
        <el-button type="primary" @click="confirm">{{ t('common.confirm') }}</el-button>
    </div>
</template>
<script lang="ts" setup>
import { ElRadio, ElRadioGroup, ElFormItem } from 'element-plus';
import { createWebMap, getWebTileUrl } from '../../utils/newmap';
import { onMounted, onUnmounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { i18n } from '~/i18n';

const { t } = useI18n();
const props = defineProps({
  dialogify: {
    type: Object,
    required: false,
    default: () => ({
      width: '512px',
      height: '530px',
      title: i18n.global.t('selectLngLat.title')
    })
  },
  isGaode: {
    type: Boolean,
    required: false,
    default: true
  },
  isRoadway: {
    type: Boolean,
    required: false,
    default: true
  },
  map: {
    type: Object,
    required: true
  }
})

const crs = ref(2000);
const emit = defineEmits(['confirm', 'cancel'])


const close = () => {
    emit('cancel', null)
}
const confirm = () => {
    // @ts-ignore
    let lnglat = webmap ? webmap.getCenter() : null;
    // @ts-ignore
    emit('confirm', {
      lnglat,
      crs: crs.value
    })
}

// @ts-ignore
let webmap
onMounted(() => {
    setTimeout(()=> {
     let svc = props.map.getService();
     webmap = createWebMap("webmap_container", svc, svc.webMapUrl(getWebTileUrl(props.isGaode, props.isRoadway) as any));
    }, 1000)
});

onUnmounted(()=> {
    // @ts-ignore
    webmap?.remove();// 移除地图
})
</script>

<style scoped>
#webmap_container {
  width: 100%;
  height: 480px;
}
.dialog-footer {
    display: flex;
    justify-content: flex-end;
    margin-right: 5px;
}
</style>

