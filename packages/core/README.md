 # 说明
 
    核心库
    
    主要是把vjmap用vue3进行了一定程度的封装

    此工程不能单独运行，主要是用于其他工程代码的共享用途

# 用法

```vue
<template>
  <map-view
    id="map-container"
    :serviceUrl="serviceUrl"
    :accessToken="accessToken"
    :openMapParam="openMapParam"
    :isVectorStyle="false"
    @loaded="mapLoaded"
  >
    <vj-navigation-control :position="'top-left'" />
    <vj-marker :lngLat="[3, 8]">
      <template v-slot:icon>
        <img src="https://vjmap.com/assets/images/arrow.png" />
      </template>
      <vj-popup :offset="-20">
        <div>I am the content of an attached Popup</div>
      </vj-popup>
    </vj-marker>

    <vj-geometry-circle :center="[3, 8]" :radius="15" :fillColor="'#ffff00'" />
    <vj-geometry-polygon :path="[[0, 0], [0, 20], [20, 20], [20, 0], [0, 0]]">
      <template v-slot:popup>
        <vj-popup>
          <div>My content</div>
        </vj-popup>
      </template>
    </vj-geometry-polygon>
    <vj-geometry-raw :source="myGeoJSON">
      <vj-geometry-line :color="'red'" :outlineColor="'blue'" />
      <vj-geometry-fill :color="'red'" :outlineColor="'blue'" />
    </vj-geometry-raw>
  </map-view>
</template>

<script setup lang="ts">
import MapView from '##/components/MapView/Map.vue'
import VjMarker from '##/components/Marker/index.vue'
import VjPopup from '##/components/Popup/index.vue'
import VjNavigationControl from '##/components/Controls/Navigation/index.vue'
import VjGeometryCircle from '##/components/Geometry/GeometryCircle.vue'
import VjGeometryPolygon from '##/components/Geometry/GeometryPolygon.vue'
import VjGeometryFill from '##/components/Geometry/GeometryFill.vue'
import VjGeometryLine from '##/components/Geometry/GeometryLine.vue'
import VjGeometryRaw from '##/components/Geometry/GeometryRaw.vue'
import { reactive, ref } from 'vue';
import vjmap, { Map } from 'vjmap';
const serviceUrl = ref("https://vjmap.com/server/api/v1"); 
const accessToken = ref("token")
const openMapParam = reactive({
  mapid: "sys_zp", // 地图ID,(请确保此ID已存在，可上传新图形新建ID)
  mapopenway: vjmap.MapOpenWay.GeomRender, // 以几何数据渲染方式打开
  style: vjmap.openMapDarkStyle() // div为深色背景颜色时，这里也传深色背景样式
})

const myGeoJSON: any = reactive({
    type: 'FeatureCollection',
    features: [{
      type: 'Feature',
      geometry: {
        type: 'Polygon',
        coordinates: [[[30,30],[30,50],[50,50],[50,30],[30,30]]]
      },
      properties: {}
    }]
})

const mapLoaded = async (map: Map) => {
  let svc = map.getService();
  // 获取所有图层
  const layers = svc.getMapLayers();
  map.enableLayerClickHighlight(svc, e => {
      e && console.info(`type: ${e.name}, id: ${e.objectid}, layer: ${layers[e.layerindex].name}`);
  })

}

</script>


<style>
  #map-container {
    position: absolute;
    top: 0;
    bottom: 0;
    left: 0;
    right: 0;
    background: #022B4F;
  }
</style>

```
