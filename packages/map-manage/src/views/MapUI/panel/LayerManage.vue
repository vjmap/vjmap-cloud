<template>
    <div class="listPanel">
        <div class="header">
             <div>{{ t('panel.allLayers') }}</div>
            <el-switch
                v-model="allLayerOn"
                inline-prompt
                active-color="#13ce66"
                inactive-color="#777777"
                :active-icon="Check"
                :inactive-icon="Close"
                @change="doSwitchAllLayer"
            ></el-switch>
        </div>
        <el-scrollbar class="content">
            <ul>
                <li v-for="item in layers" :key="item.index" class="layeritem">
                    <div class="layer-colorBlock" :style="'background:' + item.color"></div>
                    <div class="layer-text" :title="item.name">{{ item.name }}</div>
                    <el-switch
                        v-model="item.isOn"
                        inline-prompt
                        active-color="#13ce66"
                        inactive-color="#777777"
                        :active-icon="Check"
                        :inactive-icon="Close"
                        @change="doSwitchLayer"
                    ></el-switch>
                </li>
            </ul>
        </el-scrollbar>
    </div>
</template>

<script setup lang="ts">
import { inject, ref } from 'vue';
import { Map } from 'vjmap'
import { useI18n } from 'vue-i18n'
import { Check, Close } from '@element-plus/icons-vue'

const { t } = useI18n()
const map = (inject('map') as Function)() as Map;
const allLayerOn = ref(true)
const layers = ref(map.getService().getMapLayers().map(e => ({
  name: e.name,
  isOn: !e.isOff,
  index: e.index,
  color: e.color,
})));


const doSwitchLayer = () => {
    switchCadLayers(map, layers.value, map.hasVectorLayer());
}

const doSwitchAllLayer = () => {
    layers.value.forEach(e => e.isOn = allLayerOn.value);
    doSwitchLayer();
}


// 切换cad图层
const switchCadLayers = async (map: Map, layers: {name: string; isOn: boolean}[], isVectorStyle: boolean) => {
  let svc = map.getService();
  let visibleLayers = layers.reduce((sum, val) => {
      if (val.isOn) {
        // @ts-ignore
        sum.push(val.name);
      }
      return sum;
    }, [])
    console.log(visibleLayers)

  if (isVectorStyle) {
    // 如果是矢量瓦片
    switchVectorLayers(map, visibleLayers);
  } else {
    // 如果是栅格瓦片
    await map.switchLayers(svc, visibleLayers)
  }
}

// 矢量瓦片切换图层 onLayers 要显示的图层名称数组
const switchVectorLayers = (map: Map, onLayers: string[]) => {
  // 通过图层名称来查找图层id
  const getLayerIdByName = (name: string) => {
    return svc.getMapLayers().findIndex(layer => layer.name === name)
  }
  // 增加实体图层判断条件,只要满足任何一种类型即可,如 ['图层一','图层二']
  const conditionLayers = (layers: string[], inputIsIndex: boolean) => {
    if (!Array.isArray(layers)) layers = [layers];// 先转成数组，再统一用数组去算吧
    let layerIndexs: number[] = [];
    if (!inputIsIndex) {
      // 如果输入的不是图层索引，是图层名称，则需要转成图层索引
      layerIndexs = layers.map(layer => getLayerIdByName(layer)); // 把图层名称转为图层索引，在矢量瓦片中图层是用索引来表示的
    }
    if (layerIndexs.length == 0) {
      layerIndexs = [-1]; // 如果全部关闭，防止数组为空，加一个不存在的
    }
    return [
      "match",
      ['get', 'layer'],
      layerIndexs,
      true,
      false
    ]
  }
  // 获取之前的默认的矢量图层样式，然后在当前样式中，对矢量图层的数据进行图层进行过滤
  let style = map.getStyle();
  let svc = map.getService();
  let vectorStyle = svc.vectorStyle();
  let vectorLayerIds = vectorStyle.layers.map(layer => layer.id);
  let filter = conditionLayers(onLayers, false);
  for (let i = 0; i < style.layers.length; i++) {
    if (vectorLayerIds.includes(style.layers[i].id)) {
      // @ts-ignore
      style.layers[i].filter = filter; // 设置过滤条件
    }
  }
  map.setStyle(style);
}
</script>

<style scoped lang="scss">
.listPanel {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;

    .header {
        display: flex;
        flex-direction: row;
        justify-content: space-between;
        border-bottom: 1px solid #989898;
        align-items: center;
    }

    .layeritem {
        display: flex;
        flex-direction: row;
        justify-content: space-between;
        align-items: center;
    }
    .content {
        flex: 1;
    }
    ul li {
        height: 40px;
        line-height: 40px;
        display: flex;
        align-items: center;
        border-bottom: 1px solid #989898;
        position: relative;
    }

    ul li .layer-colorBlock {
        border: 1px solid #989898;
        display: inline-block;
        width: 16px;
        height: 100%;
    }

    .layer-text {
        flex: 1;
        text-align: left;
        margin-left: 5px;
        white-space: nowrap;
        text-overflow: ellipsis;
        overflow: hidden;
        word-break: break-all;
        width: 200px;
    }
}
</style>