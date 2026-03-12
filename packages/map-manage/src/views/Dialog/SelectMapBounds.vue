<template>
     <div id="cadmap_container">
    </div>
    <div class="dialog-footer">
      <el-button type="success" @click="pickBounds">{{ t('selectMapBounds.pickBounds') }}</el-button>
      <el-button @click="close">{{ t('common.cancel') }}</el-button>
      <el-button type="primary" @click="confirm">{{ t('common.confirm') }}</el-button>
    </div>
</template>
<script lang="ts" setup>
import { createCadMap } from '../../utils/newmap';
import { onMounted, onUnmounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { i18n } from '~/i18n';
import vjmap from 'vjmap';

const { t } = useI18n();
const props = defineProps({
  dialogify: {
    type: Object,
    required: false,
    default: () => ({
      width: '512px',
      height: '530px',
      title: i18n.global.t('selectMapBounds.title')
    })
  },
  svc: {
    type: Object,
    required: true
  },
  openMapParams: {
    type: Object,
    required: true
  }
})

const crs = ref(2000);
const emit = defineEmits(['confirm', 'cancel'])
let bounds = ref('');
let cadmap: any;
const close = () => {
    emit('cancel', null)
}
const confirm = () => {
    if (bounds.value) {
      // @ts-ignore
      emit('confirm', {
        bounds,
        crs
      })
    }
}

const pickBounds = async () => {
  let drawRect = await vjmap.Draw.actionDrawRectangle(cadmap, {
  });
  if (drawRect.cancel) {
      return ;// 取消操作
  }
  let co = drawRect.features[0].geometry.coordinates[0];
  co = cadmap.fromLngLat(co);
  let geoBounds = vjmap.GeoBounds.fromDataExtent(co);
  bounds.value = geoBounds.toString(8)
  return bounds.value;
}

onMounted(async () => {
    setTimeout(async ()=> {
     // @ts-ignore
     cadmap = await createCadMap("cadmap_container", props.svc, props.openMapParams);
     let res = await pickBounds();
     if(res) {
      confirm()
     }
    }, 1000)
});

onUnmounted(()=> {
    // @ts-ignore
    cadmap?.remove();// 移除地图
})
</script>

<style scoped>
#cadmap_container {
  width: 100%;
  height: 480px;
  background-color: #022B4F;
  overflow: hidden;
}
.dialog-footer {
    display: flex;
    justify-content: flex-end;
    margin-right: 5px;
}
</style>

