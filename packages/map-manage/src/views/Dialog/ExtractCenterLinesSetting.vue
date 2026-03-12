<script setup lang="ts">
import { ElRow, ElButton, ElTable, ElTableColumn, ElForm, ElSlider, ElFormItem, ElInput, ElInputNumber, ElSwitch, ElDivider, inputNumberEmits } from 'element-plus'
import vjmap, { Draw } from 'vjmap';
import { onMounted, onUnmounted, ref, nextTick, toRaw, watch } from "vue"
import { useI18n } from 'vue-i18n'
import { i18n } from '~/i18n'
import { showError } from '../../utils/ui';

const { t } = useI18n()
import { drawCenterLines } from '~/lib/mapExtractCenterLines';
import { getMapAllCircles, getMapAllTexts, isNumeric, pick3dPolylines, setMapRasterLayerStyle } from '~/utils/map';
import DrawJsonView from '~/views/Dialog/drawJsonView.vue'
import { useAppStore } from '~/store/app'
import { dialog } from '~/lib/dialog';
import SelectValues from './selectValues.vue';
import { open3dMap } from '~/utils/map';
import { useDrag } from '~/lib/drag';
const app = useAppStore();

const prop = defineProps({
  data: {
    type: Object,
    required: true
  },
  context: {
    type: Object,
    required: true
  }
})

const map = prop.context.map;

const dataId = 'pipe3d_data_' + vjmap.RandomID();
// Form data
const formData = ref({
  collinearTolerance: 1.0,
  duplicateTolerance: 0.2,
  spaceDistancePairs: [
    { min: 2.5, max: 7.5 }
  ],
  maxGapDistance: 15,
  numDecimalDigits: 3,
  minDlMinRatio: 0.01,
  paralleSlopeAngleTolerance: 1.5,
  mergeSlopeAngleTolerance: 20,
  maxCenterMergeDistance: 15,
  minCenterDistance: 5.1,
  bConnectGrapLine: true,
  bMergeNode: true,
  bFilterShortLine: true,
  bMergeLine: true,
  bSaveParalleLineJson: false,
  bCenterGeoJson: false,
  bExtractLines: false
})

const mapOpacity = ref(1);
const hideShowExtractCenterLines = ref(0);
const centerLineViewMode = ref(false); // 中心线浏览模式 （可分为编辑模式和浏览模式）

let cancelDrawCb: Function[] = [];
const close = () => {
  if (cancelDrawCb.length > 0) {
    cancelDrawCb.forEach((cb: Function) => {
      cb();
    });
    cancelDrawCb = [];
  }
  if (prop.context && prop.context.removeControl) {
    prop.context.removeControl();
  }
  if (mapOpacity.value != 1) {
    setMapRasterLayerStyle(map, { rasterOpacity: 1 });
  }
}

const addDistancePair = () => {
  formData.value.spaceDistancePairs.push({ min: 0, max: 0 });
}

const removeDistancePair = (index: number) => {
  formData.value.spaceDistancePairs.splice(index, 1);
}


const extractCenterLines = async (type: number) => {
  if (type == 0 && cancelDrawCb.length > 0) {
    cancelDrawCb.forEach((cb: Function) => {
      cb();
    });
    cancelDrawCb = [];
  }
  let strBounds;
  let isContains = false;
  if (type == 1) {
    // 如果是手动，先在图中选择一个区域
    if (map.logInfo) map.logInfo(i18n.global.t('extractCenterLinesSetting.selectRegionFirst'), "success", 10000);
    // 先在地图上绘制一个矩形,做为裁剪区域
    let snapObj = {}; // 设置的捕捉的实体
    let res = await Draw.actionDrawRectangle(map, {
      api: {
        getSnapFeatures: snapObj //要捕捉的数据项在后面，通过属性features赋值
      },
      contextMenu: (e: any) => {
        // 给地图发送Enter键消息即可取消，模拟按Enter键
        map.fire("keyup", { keyCode: 13 })
      }
    }) as any;
    if (res.cancel) {
      return // 取消操作
    }
    // 获取所绘制的坐标
    let rectCoord = map.fromLngLat(res.features[0].geometry.coordinates[0]);
    // 取左下角和右下角两个点
    let bounds: [number, number, number, number] = [rectCoord[0].x, rectCoord[0].y, rectCoord[2].x, rectCoord[2].y];
    strBounds = bounds.join(',');
    isContains = bounds[0] > bounds[2];
  } else if (type == 2) {
    // 如果是多边形，先在地图上绘制一个多边形
    let res = await Draw.actionDrawPolygon(map, {
    }) as any;
    if (res.cancel) {
      return // 取消操作
    }
    // 获取所绘制的坐标
    let coords = map.fromLngLat(res.features[0].geometry.coordinates[0]).map((pt: any) => pt.toArray().join(','))
    strBounds = coords.join(';');
    isContains = true;
  }

  if (map.logInfo) map.logInfo(i18n.global.t('extractCenterLinesSetting.extracting'), "success", 2000);

  let svc = map.getService();
  let data = toRaw(formData.value);

  const spaceDistancePairs = [...data.spaceDistancePairs].filter(pair => pair.min > 0 && pair.max > 0 && pair.min < pair.max);
  const minDistances = spaceDistancePairs.map(pair => pair.min);
  const maxDistances = spaceDistancePairs.map(pair => pair.max);

  let result = await svc.execCommand("extractCenterLines", {
    ...data,
    isContains,
    bounds: strBounds,
    minSpaceDistance: minDistances.join(","),
    maxSpaceDistance: maxDistances.join(","),
    mapid: svc.currentMapParam()?.mapid,
    version: svc.currentMapParam()?.version,
    layer: svc.currentMapParam()?.layer,
    geom: svc.currentMapParam()?.mapopenway != vjmap.MapOpenWay.Memory
  }, "_null", "v1");

  if (result.error) {
    showError(result.error);
    return;
  }
  cancelDrawCb.push(drawCenterLines(map, result));
  hideShowExtractCenterLines.value = 1;
}

const switchExtractCenterLines = () => {
  // 获取所有绘图图层的sources
  let sources = Object.keys(map.getStyle().sources).filter((source: any) => source.indexOf("vjmap-map-draw-") == 0);
  sources.forEach((sourceID: any) => {
    if (hideShowExtractCenterLines.value == 1) {
      map.hideSource(sourceID);
    } else {
      map.showSource(sourceID);
    }
  });
  hideShowExtractCenterLines.value = hideShowExtractCenterLines.value == 1 ? 2 : 1;
}

const switchCenterLineViewMode = () => {
  centerLineViewMode.value = !centerLineViewMode.value;
  if (!centerLineViewMode.value) {
    map.getDrawLayer().changeMode("simple_select")
  } else {
    map.getDrawLayer().changeMode("static")
  }
}

const pickLine = async (is3D: boolean) => {
  await pick3dPolylines(map, {
    is2dline: !is3D,
    searchRadiusRatio: 5,
    selectSuggestionValue: (texts: any, options: any) => {
      return dialog({
        is: SelectValues,
        props: {
          dialogify: {
            width: '300px',
            title: i18n.global.t('extractCenterLinesSetting.selectElevationZ')
          },
          values: texts,
          value: texts.length > 0 ? texts[0] : "",
          isSnapMap: false
        }
      })
    }
  })
  hideShowExtractCenterLines.value = 1;
}

const viewCenterData = async () => {
  let draw = map.getDrawLayer();
  let geojson = map.fromLngLat(draw.getAll());
  let val = JSON.stringify(geojson, null, 4)
  let res = await dialog({
    is: DrawJsonView,
    props: {
      json: val,
      showFooterButton: true,
      dialogify: {
        width: '700px',
        title: i18n.global.t('extractCenterLinesSetting.centerLineData')
      }
    },
    showBtn: false,
  })
  if (res && res.cancel) {
    return;
  }
  if (res) {
    try {
      if (res == val) {
        return;
      }
      let json = JSON.parse(res);
      draw.set(map.toLngLat(json));
    } catch (error) {
      // 如果解析失败，则提示错误
      showError(JSON.stringify(error));
    }
  }
}

// 使用拖动功能
const { handleMouseDown, dragStyle } = useDrag({
  triggerSelector: '.title-bar'
});

const STORAGE_KEY = 'extractCenterLinesSettings';

const saveFormDataToStorage = () => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(formData.value));
}

const loadFormDataFromStorage = () => {
  const savedData = localStorage.getItem(STORAGE_KEY);
  if (savedData) {
    try {
      const parsedData = JSON.parse(savedData);
      formData.value = { ...formData.value, ...parsedData };
    } catch (error) {
      console.error('Error loading saved settings:', error);
    }
  }
}



onMounted(() => {
  loadFormDataFromStorage();
  // 拖拽相关事件监听已经在 useDrag composable 中处理
  // 非编辑模式下，鼠标悬浮时，显示信息提示内容
  let curHoverFeature: any = null;
  map.on("draw.static.mouseenter", (e: any) => {
    if (e.event.featureTarget) {
      curHoverFeature = e.event.featureTarget;
      popup.setLngLat(e.event.lngLat);
      popup.setHTML(JSON.stringify(e.event.featureTarget.properties, null, 4) + "<br>" + i18n.global.t('extractCenterLinesSetting.clickToViewProperty'));
      popup.addTo(map);
      let draw = map.getDrawLayer();
      e.event.featureTarget.properties.oldColor = e.event.featureTarget.properties.color;
      draw.setFeatureProperty(e.event.featureTarget.id, "color", "red")
    }
  });

  map.on("draw.static.mouseleave", (e: any) => {
    if (popup) popup.remove();
    if (curHoverFeature) {
      let draw = map.getDrawLayer();
      draw.setFeatureProperty(curHoverFeature.id, "color", curHoverFeature.properties.oldColor)
      delete curHoverFeature.properties.oldColor;
      curHoverFeature = null;
    }
  });
  map.on("draw.static.click", async (e: any) => {
    if (e.event.featureTarget) {
      let feature = e.event.featureTarget;
      if (feature.source) {
        // 需要获取数据源中的数据，因为绘制时有可能有是分段绘制的
        let source = map.getSourceData(feature.source);
        feature = source.features.find((f: any) => f.id == feature.id);
        if (!feature) return;
      }
      let geojson = {
        "type": "Feature",
        "geometry": { ...feature.geometry },
        "properties": { name: "", ...feature.properties }
      }
      geojson.geometry.coordinates = geojson.geometry.coordinates.map((coord: any) => {
        let pt = map.fromLngLat(coord);
        return [pt.x, pt.y];
      })

      delete geojson.properties.color;
      let val = JSON.stringify(geojson, null, 4)
      let res = await dialog({
        is: DrawJsonView,
        props: {
          json: val,
          showFooterButton: true,
          dialogify: {
            width: '700px',
            title: i18n.global.t('extractCenterLinesSetting.currentLineData')
          }
        },
        showBtn: false,
      })
      if (res && res.cancel) {
        return;
      }
      if (res) {
        try {
          if (res == val) {
            return;
          }
          let json = JSON.parse(res);
          let draw = map.getDrawLayer();

          // Compare coordinates and properties sections of the JSON strings
          let resCoordIndex = res.indexOf('"coordinates"');
          let valCoordIndex = val.indexOf('"coordinates"');
          let resPropIndex = res.indexOf('"properties"');
          let valPropIndex = val.indexOf('"properties"');

          // If coordinates section is identical, use original coordinates
          if (res.substring(resCoordIndex, resPropIndex) != val.substring(valCoordIndex, valPropIndex)) {
            json.geometry.coordinates = json.geometry.coordinates.map((coord: any) => {
              let pt = map.toLngLat(coord);
              return [pt[0], pt[1]];
            })

            draw.setFeatureProperty(feature.id, "coordinates", [...json.geometry.coordinates]);
          }
          for (let attr in json.properties) {
            if (feature.properties[attr] != json.properties[attr]) {
              draw.setFeatureProperty(feature.id, attr, json.properties[attr]);
            }
          }
        } catch (error) {
          // 如果解析失败，则提示错误
          showError(JSON.stringify(error));
        }
      }
    }
  });

});

onUnmounted(() => {
  map.removeSourceEx("textPositionPosGeojson");
  map.removeSourceEx("elevationTexts");
  map.removeSourceEx("stretchCenterLine");
  let findMarkers = map.getMarkers().filter((marker: any) => marker.tag == "autoFind" || marker.tag == "addElevation");
  findMarkers.forEach((marker: any) => marker.remove());

  // 拖拽相关事件监听已经在 useDrag composable 中处理
  map.off("draw.static.mouseenter");
  map.off("draw.static.mouseleave");
  map.off("draw.static.click");

  saveFormDataToStorage();
});

const popup = new vjmap.Popup({
  closeButton: false
});


const measureDistance = async(obj: any, attr: string) => {
  let line = await vjmap.Draw.actionDrawLineSting(map, {
    pointCount: 2,// 只需二个点，绘制完二个点后，自动结束
  })
  if(line.cancel) {
    return;
  }
  let pt1 = map.fromLngLat(line.features[0].geometry.coordinates[0]);
  let pt2 = map.fromLngLat(line.features[0].geometry.coordinates[1]);
  let distance = pt1.distanceTo(pt2);
  obj[attr] = distance;
}

const autoSetOtherDistance = () => {
  let maxDistances = formData.value.spaceDistancePairs.map(pair => pair.max);
  let maxDistanceValue = Math.max(...maxDistances);
  let minDistances = formData.value.spaceDistancePairs.map(pair => pair.min);
  let minDistanceValue = Math.min(...minDistances);
  formData.value.maxCenterMergeDistance = maxDistanceValue * 2;
  formData.value.maxGapDistance = maxDistanceValue * 2;
  formData.value.minCenterDistance = maxDistanceValue;
  formData.value.collinearTolerance = minDistanceValue / 5;
  formData.value.duplicateTolerance = minDistanceValue / 20;
}

const splitCenterLine = async() => {
  let draw = map.getDrawLayer();
  map.logInfo(i18n.global.t('extractCenterLinesSetting.selectLineToSplit'), "success", 2000);
  let selected = await vjmap.Draw.actionSelect(map, draw, {
    selectSingle: true
  });
  if (selected.features.length == 0) return;
  let feature = selected.features[0];
  if (feature.source) {
    let source = map.getSourceData(feature.source);
    feature = source.features.find((f: any) => f.id == feature.id);
  }
  
  let coords = map.fromLngLat(feature.geometry.coordinates);
  
  let marker: any;
  let closestPointResult: any;
  let secPosAction = await vjmap.Draw.actionDrawPoint(map, {
    api: {
      getSnapFeatures: {
        features: [feature]
      } 
    },
    updatecoordinate: (e: any) => {
        if (!e.lnglat) return;
        const co = map.fromLngLat(e.lnglat);
        // 计算与线的最近点
        const res = vjmap.closestPointOnPolylines(co, [coords]);
        if (!marker) {
          marker = new vjmap.Marker({color: "red"})
          marker.setLngLat(map.toLngLat(res.closestPoint));
          marker.addTo(map);
        } else {
          marker.setLngLat(map.toLngLat(res.closestPoint));
        }
        closestPointResult = res;
    }});
    if(marker)marker.remove();
    if (secPosAction.cancel) {
      return;
    }
  
    console.log(closestPointResult);
  
    // 根据最近点拆分线段
    let firstPart = coords.slice(0, closestPointResult.closestPointIndex + 1);
    firstPart.push(closestPointResult.closestPoint);
    
    let secondPart = [closestPointResult.closestPoint];
    secondPart = secondPart.concat(coords.slice(closestPointResult.closestPointIndex + 1));

    // 去掉重复点
    firstPart = firstPart.filter((coord: any, index: number) => {
      if (index === 0) return true;
      return !vjmap.geoPoint(coord).equals(vjmap.geoPoint(firstPart[index - 1]));
    });

    secondPart = secondPart.filter((coord: any, index: number) => {
      if (index === 0) return true; 
      return !vjmap.geoPoint(coord).equals(vjmap.geoPoint(secondPart[index - 1]));
    });
    if (firstPart.length <= 1 || secondPart.length <= 1) {
      map.logInfo(i18n.global.t('extractCenterLinesSetting.splitFailed'), "error", 2000);
      return;
    }
    // 删除原来的线
    draw.delete(feature.id);

    // 添加拆分后的两条线
    let feature1 = {
        type: "Feature",
        properties: {...feature.properties},
        geometry: {
            type: "LineString",
            coordinates: map.toLngLat(firstPart)
        },
        id: feature.id
    };
    
    let id2 = feature.id + 60000 + vjmap.randInt(1, 1000);
    let feature2 = {
        type: "Feature", 
        properties: {...feature.properties, id: id2},
        geometry: {
            type: "LineString",
            coordinates: map.toLngLat(secondPart)
        },
        id: id2
    };

    draw.add(feature1);
    draw.add(feature2);
}

const mergeCenterLine = async() => {
  let draw = map.getDrawLayer();
  map.logInfo(i18n.global.t('extractCenterLinesSetting.selectFirstLine'), "error", 2000);
  let selected1 = await vjmap.Draw.actionSelect(map, draw, {
    selectSingle: true
  });
  if (selected1.cancel) {
    return;
  }
 
  let feature1 = selected1.features[0];
   // 先选中此实体
  map.logInfo(i18n.global.t('extractCenterLinesSetting.selectSecondLine'), "error", 2000);
  let selected2;
  while(true) {
    selected2 = await vjmap.Draw.actionSelect(map, draw, {
      selectSingle: true
    });
    if (selected2.cancel) {
      return;
    }
    if (selected2.features[0].id != feature1.id) {
      break;
    } else {
      map.logInfo(i18n.global.t('extractCenterLinesSetting.cannotMergeSameLine'), "error", 2000);
    }
  }
  let feature2 = selected2.features[0];
  if (feature1.source) {
    let source = map.getSourceData(feature1.source);
    feature1 = source.features.find((f: any) => f.id == feature1.id);
  }
  if (feature2.source) {
    let source = map.getSourceData(feature2.source);
    feature2 = source.features.find((f: any) => f.id == feature2.id);
  }
  let coords1 = map.fromLngLat(feature1.geometry.coordinates);
  let coords2 = map.fromLngLat(feature2.geometry.coordinates);
  // 找到两条线最近的端点
  let p1Start = coords1[0];
  let p1End = coords1[coords1.length - 1];
  let p2Start = coords2[0]; 
  let p2End = coords2[coords2.length - 1];

  // 计算各端点间距离
  let d1 = vjmap.geoPoint(p1Start).distanceTo(p2Start);
  let d2 = vjmap.geoPoint(p1Start).distanceTo(p2End);
  let d3 = vjmap.geoPoint(p1End).distanceTo(p2Start);
  let d4 = vjmap.geoPoint(p1End).distanceTo(p2End);

  // 找出最小距离对应的端点组合
  let minDist = Math.min(d1, d2, d3, d4);
  let mergedCoords = [];
  
  if (minDist === d1) {
    // p1Start - p2Start最近,需要反转第一条线
    mergedCoords = [...coords1.reverse(), ...coords2];
  } else if (minDist === d2) {
    // p1Start - p2End最近,需要反转第一条线和第二条线
    mergedCoords = [...coords1.reverse(), ...coords2.reverse()];
  } else if (minDist === d3) {
    // p1End - p2Start最近,直接拼接
    mergedCoords = [...coords1, ...coords2];
  } else {
    // p1End - p2End最近,需要反转第二条线
    mergedCoords = [...coords1, ...coords2.reverse()];
  }

  // 去除重复点
  let uniqueCoords = mergedCoords.filter((coord: any, index: number) => {
      if (index === 0) return true;
      return !vjmap.geoPoint(coord).equals(vjmap.geoPoint(mergedCoords[index - 1]));
    });


  // 删除原来的两条线
  draw.delete(feature1.id);
  draw.delete(feature2.id);

  // 添加合并后的新线
  let newFeature = {
    type: "Feature",
    properties: {...feature1.properties},
    geometry: {
      type: "LineString",
      coordinates: map.toLngLat(uniqueCoords)
    },
    id: feature1.id
  };

  draw.add(newFeature);
  
}


let elevationTextsResult: any;
let findCircles: any;
const autoFindElevation = async () => {
  if (!elevationTextsResult) {
    elevationTextsResult = await getMapAllTexts(map);
  }
  let maxDistances = formData.value.spaceDistancePairs.map(pair => pair.max);
  let maxDistanceValue = Math.max(...maxDistances);
  let minDistances = formData.value.spaceDistancePairs.map(pair => pair.min);
  let minDistanceValue = Math.min(...minDistances);
  if (!findCircles) {
    findCircles = await getMapAllCircles(map, minDistanceValue / 10, maxDistanceValue) || [];
  }
  let geojson = map.fromLngLat(map.getDrawLayer().getAll());
  let coords = geojson.features.map((f: any) => f.geometry.coordinates.map((c: any) => vjmap.geoPoint(c)));
  findCircles.forEach((circle: any) => {
    let res = vjmap.closestPointOnPolylines(circle.position, coords);
    circle.closestPoint = res.closestPoint;
    if (circle.closestPoint) {
      circle.closestDistance = circle.closestPoint.distanceTo(circle.position);
    }
  });
   // 根据距离过滤
   findCircles = findCircles.filter((circle: any) => circle.closestDistance !== undefined && circle.closestDistance < maxDistanceValue / 2);
   let radius = elevationTextsResult.textMeanHeight * 2; // 以文字平均高度的2倍做为搜索距离 这个数值根据实际情况调节
   // 求每个点的高程值
   findCircles.forEach((circle: any) => {
    // 先根据是否是数字，再根据距离过滤
    let texts = elevationTextsResult.texts
      .filter((item: any) => isNumeric(item.text) && item.text.indexOf(".") > 0)
      .filter(
        (item: any) =>
          vjmap.geoPoint(circle.position).distanceTo(item.position) <= radius
      );

    texts = texts.sort((a: any, b: any) => {
      const distA = vjmap.geoPoint(circle.position).distanceTo(a.position);
      const distB = vjmap.geoPoint(circle.position).distanceTo(b.position);
      return distA - distB;
    });
    if (texts.length > 0) {
      circle.elevation = +texts[0].text;
      circle.elevationTextPosition = texts[0].position;
      circle.color = vjmap.randomColor();
      circle.tag = "autoFind"
    }
  });
  findCircles = findCircles.filter((circle: any) => circle.elevation !== undefined);

  let findMarkers = map.getMarkers().filter((marker: any) => marker.tag == "autoFind");
  findMarkers.forEach((marker: any) => marker.remove());

  let textPositionPosGeojson: any = {
    type: "FeatureCollection",
    features: []
  }
  findCircles.forEach((circle: any, index: number) => {
    addElevationMarker(circle);
    textPositionPosGeojson.features.push({
      id: index,
      type: "Feature",
      properties: {
        color: circle.color
      },
      geometry: {
        type: "Point",
        coordinates: map.toLngLat(circle.elevationTextPosition)
      }
    });
  });

  map.removeSourceEx("textPositionPosGeojson");
  let circle = new vjmap.Circle({
    sourceId: "textPositionPosGeojson",
    data: textPositionPosGeojson,
    circleColor: ['get', 'color'],
    circleRadius: 10,
    circleOpacity: 0.7
  });
  circle.addTo(map);

}

const addElevationMarker = (item: any) => {
  // 创建自定义HTML元素
  const el = document.createElement('div');
    el.className = 'elevation-marker';
    el.innerHTML = `
      <div class="elevation-text" style="
        font-size: 12px;
        font-weight: bold;
        padding: 2px 6px;
        border-radius: 4px;
        position: relative;
        border: 1px solid #ccc;
        background-color: ${item.color};
        color: ${item.fontColor ?? "#f33"} ;
        opacity: 1.0;
      ">
        <button class="close-button" style="position: absolute; top: -5px; right: 0; background: none; border: none; cursor: pointer; font-size: 16px; color: #333;" type="button" >×</button>
        ${item.elevation}
        <div class="arrow-down" style="
          position: absolute;
          bottom: -8px;
          left: 50%;
          transform: translateX(-50%);
          width: 0;
          height: 0;
          border-left: 8px solid transparent;
          border-right: 8px solid transparent;
          border-top: 8px solid ${item.color};
        "></div>
      </div>
    `;
    
    // 创建标记
    let marker = new vjmap.Marker({
      element: el,
      anchor: 'bottom',
      draggable: item.canDrag ?? false,
      offset: [0, -8]
    });

    // @ts-ignore
    if (item.tag) marker.tag = item.tag;
    // @ts-ignore
    marker.id = vjmap.RandomID();

    // @ts-ignore
    marker.elevationValue = item.elevation;
    
    marker.setLngLat(map.toLngLat(item.position));
    marker.addTo(map);

    marker.getElement().querySelector(".close-button")?.addEventListener("click", event => {
       marker.remove();
    })
}

const addElevation = async () => {
  let posAction = await vjmap.Draw.actionDrawPoint(map);
  if (posAction.cancel) {
    return;
  }
  if (!elevationTextsResult) {
    elevationTextsResult = await getMapAllTexts(map);
  }
  let pos = map.fromLngLat(posAction.features[0].geometry.coordinates);
  let minDistances = formData.value.spaceDistancePairs.map(pair => pair.min);
  let minDistanceValue = Math.min(...minDistances);
  let radius = (elevationTextsResult?.textMeanHeight * 2) || minDistanceValue * 2 || 10; 
  // 先根据是否是数字，再根据距离过滤
  let texts = (elevationTextsResult?.texts || [])
      .filter((item: any) => isNumeric(item.text) && item.text.indexOf(".") > 0)
      .filter(
        (item: any) =>
          vjmap.geoPoint(pos).distanceTo(item.position) <= radius
      );

  texts = texts.sort((a: any, b: any) => {
    const distA = vjmap.geoPoint(pos).distanceTo(a.position);
    const distB = vjmap.geoPoint(pos).distanceTo(b.position);
    return distA - distB;
  });

  texts = texts.map((item: any) => item.text);

  let res = await dialog({
      is: SelectValues,
      props: {
        dialogify: {
          width: '300px',
          title: i18n.global.t('extractCenterLinesSetting.selectElevationZ')
        },
        values: texts,
        value: texts.length > 0 ? texts[0] : "",
        isSnapMap: false
      }
  })
  if (res.cancel) {
    return;
  }
  let elevation = +res.value;
  if (isNaN(elevation)) {
    showError(i18n.global.t('extractCenterLinesSetting.elevationMustBeNumber'));
    return;
  }
  addElevationMarker({
    position: pos,
    elevation: elevation,
    color: "#fff",
    fontColor: "#00f",
    tag: "addElevation",
    canDrag: true
  });
  
}

const autoSetElevation = async () => {
  // 获取所有高程注记
  let markers = map.getMarkers().filter((marker: any) => isNumeric(marker.elevationValue));
  let elevationValues = markers.map((marker: any) => {
    return {
      position: map.fromLngLat(marker.getLngLat()),
      elevation: marker.elevationValue
    }
  });
  let maxDistances = formData.value.spaceDistancePairs.map(pair => pair.max);
  let maxDistanceValue = Math.max(...maxDistances);
  let threshold = maxDistanceValue / 3;
  // 获取所有中心线
  let centerLines = map.fromLngLat(map.getDrawLayer().getAll());
  
  // 迭代计算所有线的高程值
  let maxIterations = 20; // 最大迭代次数
  let iteration = 0;
  let hasChanges = true;

  while (hasChanges && iteration < maxIterations) {
    hasChanges = false;
    iteration++;

    // 遍历每条线
    centerLines.features.forEach((feature: any) => {
      let coords = feature.geometry.coordinates;
      let points = coords.map((coord: any) => vjmap.geoPoint(coord));
      let elevations: any[] = feature.properties.elevations || new Array(points.length).fill(undefined);
      
      // 第一步：找到每个高程点与线的最近点
      elevationValues.forEach((elevValue: any) => {
        let res = vjmap.closestPointOnPolylines(elevValue.position, [points]);
        if (res.closestLength <= threshold) {
          // 检查是否与线上已有点很近
          let foundExistingPoint = false;
          for (let i = 0; i < points.length; i++) {
            if (points[i].distanceTo(res.closestPoint) <= threshold) {
              // 更新已有点的高程
              if (elevations[i] === undefined) {
                elevations[i] = elevValue.elevation;
                hasChanges = true;
              }
              foundExistingPoint = true;
              break;
            }
          }
          if (!foundExistingPoint) {
            // 在线上添加新点
            let newIndex = res.closestPointIndex + 1;
            points.splice(newIndex, 0, res.closestPoint);
            elevations.splice(newIndex, 0, elevValue.elevation);
            hasChanges = true;
          }
        }
      });

      // 第二步：插值计算
      let knownIndices = elevations.map((e: any, i: number) => e !== undefined ? i : -1)
        .filter((i: number) => i !== -1)
        .sort((a: number, b: number) => a - b);

      if (knownIndices.length === 0) {
        feature.properties.elevations = elevations;
        return
      }

      if (knownIndices.length === 1) {
        // 如果只有一个已知高程点，所有点都使用这个值
        let knownElev = elevations[knownIndices[0]];
        for (let i = 0; i < elevations.length; i++) {
          if (elevations[i] === undefined) {
            elevations[i] = knownElev;
            hasChanges = true;
          }
        }
      } else {
        // 对每两个已知高程点之间的点进行插值
        for (let i = 0; i < knownIndices.length - 1; i++) {
          let startIdx = knownIndices[i];
          let endIdx = knownIndices[i + 1];
          let startElev = elevations[startIdx];
          let endElev = elevations[endIdx];
          let startPoint = points[startIdx];
          let endPoint = points[endIdx];
          let totalDist = startPoint.distanceTo(endPoint);

          // 对中间的点进行插值
          for (let j = startIdx + 1; j < endIdx; j++) {
            if (elevations[j] === undefined) {
              let distToStart = startPoint.distanceTo(points[j]);
              let ratio = distToStart / totalDist;
              elevations[j] = startElev + (endElev - startElev) * ratio;
              hasChanges = true;
            }
          }
        }

        // 处理开头和结尾的点
        let firstKnown = knownIndices[0];
        let lastKnown = knownIndices[knownIndices.length - 1];
        
        // 处理开头的点
        if (firstKnown > 0) {
          let firstKnownPoint = points[firstKnown];
          let secondKnownPoint = points[knownIndices[1]];
          let totalDist = firstKnownPoint.distanceTo(secondKnownPoint);
          let firstElev = elevations[firstKnown];
          let secondElev = elevations[knownIndices[1]];
          
          for (let i = 0; i < firstKnown; i++) {
            if (elevations[i] === undefined) {
              let distToFirst = points[i].distanceTo(firstKnownPoint);
              let ratio = distToFirst / totalDist;
              elevations[i] = firstElev + (secondElev - firstElev) * ratio;
              hasChanges = true;
            }
          }
        }
        
        // 处理结尾的点
        if (lastKnown < points.length - 1) {
          let lastKnownPoint = points[lastKnown];
          let secondLastKnownPoint = points[knownIndices[knownIndices.length - 2]];
          let totalDist = lastKnownPoint.distanceTo(secondLastKnownPoint);
          let lastElev = elevations[lastKnown];
          let secondLastElev = elevations[knownIndices[knownIndices.length - 2]];
          
          for (let i = lastKnown + 1; i < points.length; i++) {
            if (elevations[i] === undefined) {
              let distToLast = points[i].distanceTo(lastKnownPoint);
              let ratio = distToLast / totalDist;
              elevations[i] = lastElev + (secondLastElev - lastElev) * ratio;
              hasChanges = true;
            }
          }
        }
      }

      // 更新当前线的属性
      feature.properties.elevations = elevations;
      feature.geometry.coordinates = points.map((pt: any) => pt.toArray());
    });

   

    // 收集新计算出的高程点
    let newElevationValues: {position: any, elevation: number}[] = [];
    centerLines.features.forEach((feature: any) => {
      let points = feature.geometry.coordinates.map((coord: any) => vjmap.geoPoint(coord));
      feature.properties.elevations.forEach((elevation: number, index: number) => {
        if (elevation !== undefined) {
          newElevationValues.push({
            position: points[index],
            elevation: elevation
          });
        }
      });
    });

    // 更新elevationValues，只保留新计算出的点
    elevationValues = newElevationValues;
  }

  // 更新所有线的绘制
  centerLines.features.forEach((feature: any) => {
    let draw = map.getDrawLayer();
    draw.setFeatureProperty(feature.id, "elevations", feature.properties.elevations);
    // 检查高程值是否全部为0，如果是则设置颜色为红色
    const allElevationsZero = feature.properties.elevations.every((elevation: number) => !elevation);
    if (allElevationsZero) {
      draw.setFeatureProperty(feature.id, "color", "#FF0000"); // 设置为红色
    } else {
      draw.setFeatureProperty(feature.id, "color", "#00ffff"); 
    }
    draw.setFeatureProperty(feature.id, "coordinates", map.toLngLat(feature.geometry.coordinates));
  });

  await drawElevationTexts();
}

const drawElevationTexts = async () => {
  let geojson = map.getDrawLayer().getAll();
  if (!map.hasImage("stretchTextBackImg2")) {
      await map.loadImageEx("stretchTextBackImg2", "./images/textback2.png", {
          // 可以水平拉伸的两列像素设置：(除了两边和中间两角形的部分，其他两部分都能拉伸)
          //-可以拉伸x:7和x:32之间的像素
          //-可以拉伸x:42和x:62之间的像素。
          stretchX: [
              [7, 32],
              [42, 62]
          ],
          // 可以垂直拉伸的一行像素设置：
          // y:3和y:19之间的像素可以拉伸
          stretchY: [[3, 19]],
          //图像的这一部分可以包含文本（[x1，y1，x2，y2]）：
          content: [7, 3, 62, 19]
      });
  }

  const geoDatas = [];
  for(let i = 0; i < geojson.features.length; i++) {
      const pts = geojson.features[i].geometry.coordinates;
      for(let j = 0; j < pts.length; j++) {
        const pt = pts[j];
        let z = geojson.features[i].properties.elevations[j] || 0;
        const data = {
            point: pt,
            properties: {
                text:  `ID:${i + 1}(${j + 1})\nZ:${z.toFixed(2)}`
            }
        }
        geoDatas.push(data);
      }
  }

 
  map.removeSourceEx("elevationTexts");
  const symbols = new vjmap.Symbol({
      sourceId: "elevationTexts",
      data: geoDatas,
      iconAnchor: "bottom",
      iconOffset: [-2, 30],
      textTranslate: [-2, 35],
      textAnchor: "bottom",
      iconImage: "stretchTextBackImg2",
      textField: ['get', 'text'],
      textFont: ['Arial Unicode MS Regular'],
      textSize: 12,
      textColor: '#FFFFFF',
      iconTextFit: "both",
      iconAllowOverlap: true,
      textAllowOverlap: true,
      iconOpacity: 0.8,
      textOpacity: 0.8
  });
  symbols.addTo(map);
}

const deleteElevation = () => {
  let markers = map.getMarkers().filter((marker: any) => marker.tag == "autoFind");
  markers.forEach((marker: any) => {
    marker.remove();
  });
  map.removeSourceEx("elevationTexts");
  map.removeSourceEx("textPositionPosGeojson");
}

const deleteManualElevation = () => {
  let markers = map.getMarkers().filter((marker: any) => marker.tag == "addElevation");
  markers.forEach((marker: any) => {
    marker.remove();
  });
}

const stretchCenterLine = () => {
  
  const mapBounds = map.getGeoBounds(0.6);
  let len = mapBounds.width() / 3000;
  let geoDatas = [];

  // 由多段线转成多边形
  const polylineToPolygon = (path: any, len: number) => {
      return vjmap.polylineMarginToPolygon(path, {offset: len});
  }

  let geojson = map.fromLngLat(map.getDrawLayer().getAll());
  for(let i = 0; i < geojson.features.length; i++) {
      let path = geojson.features[i].geometry.coordinates;
      path = polylineToPolygon(path, len)
      geoDatas.push({
          points: map.toLngLat(path),
          properties: {
              name: geojson.features[i].properties.name || geojson.features[i].properties.id,
              color: geojson.features[i].properties.color,
              type: "line",
              baseHeight: 0,
              height: map.getMapProjection().toMeter(mapBounds.width() / 50)
          }
      })
  }

  map.removeSourceEx("stretchCenterLine");
  let fillExtrusions = new vjmap.FillExtrusion({
      sourceId: "stretchCenterLine",
      data: geoDatas,
      // 如果是hover状态时，用红色，非hover状态时，取属性中的'color'做为颜色值
      fillExtrusionColor: ['case', ['to-boolean', ['feature-state', 'hover']], 'red', ['get', 'color']],
      fillExtrusionOpacity:1.0,
      fillExtrusionHeight:['get', 'height'],
      fillExtrusionBase: ['get', 'baseHeight'],
      isHoverPointer: true,
      isHoverFeatureState: true
  });
  fillExtrusions.addTo(map);
}

const removeStretchCenterLine = () => {
  map.removeSourceEx("stretchCenterLine");
}

const threePipeLine = async () => {
  let json = map.fromLngLat(map.getDrawLayer().getAll());
  json = json.features.map((feature: any) => {
        let elevations = feature.properties.elevations || [];
        let coordinates = feature.geometry.coordinates;
        let paths = [];
        for (let i = 0; i < coordinates.length; i++) {
            paths.push([coordinates[i][0], coordinates[i][1], elevations[i] || 0]);
        }
        let data =  {
            "paths": paths,
            ...feature.properties,
            name: feature.properties.name || feature.properties.id || feature.id,
        };
        delete data.elevations;
        return data;
  });

  let svc = map.getService();
  console.log(dataId);
  await svc.saveCustomData([{
    key: dataId,
    value: json,
    ttl: '6400'// 秒
  }]);
  let mapParam = svc.currentMapParam();
  open3dMap({
    mapId: app.curMapId,
    curVersion: app.curVersion,
    dataId: dataId,
    mapopenway: mapParam?.mapopenway ?? vjmap.MapOpenWay.GeomRender
  }, app);
}



</script>


<template>
  <div class="extract-center-setting-form"
    :style="dragStyle">
    <el-row :gutter="0">
      <el-col :span="24" style="padding: 0; margin: 0; width: 100%;">
        <div class="title-bar" @mousedown="handleMouseDown">
          <h2 style="margin: 4px;">{{ t('extractCenterLinesSetting.title') }}</h2>
          <el-button @click="close" style="margin-left: 80px;">{{ t('extractCenterLinesSetting.close') }}</el-button>
        </div>
      </el-col>
    </el-row>
    <div class="form-container">
      <el-form :model="formData" size="small">

        <el-button type="primary" @click="extractCenterLines(0)" size="small">{{ t('extractCenterLinesSetting.autoExtract') }}</el-button>
        <br/>
        <el-button type="primary" @click="extractCenterLines(1)" size="small" style="margin-top: 10px;">{{ t('extractCenterLinesSetting.manualRect') }}</el-button>
        <el-button type="primary" @click="extractCenterLines(2)" size="small" style="margin-top: 10px;">{{ t('extractCenterLinesSetting.manualPolygon') }}</el-button>
        <el-divider>{{ t('extractCenterLinesSetting.tools') }}</el-divider>
        <el-button plain type="primary" @click="switchExtractCenterLines"
          size="small">{{ hideShowExtractCenterLines == 1 ? t('extractCenterLinesSetting.hideCenterLine') : t('extractCenterLinesSetting.showCenterLine') }}</el-button>
        <el-button  plain type="primary" @click="switchCenterLineViewMode"
          size="small">{{ t('extractCenterLinesSetting.centerLineMode') }}{{ centerLineViewMode ? t('extractCenterLinesSetting.editMode') : t('extractCenterLinesSetting.viewMode') }}{{ t('extractCenterLinesSetting.modeSuffix') }}</el-button>
        <br />
        <el-button plain type="primary" @click="pickLine(false)" size="small"
          style="margin-top: 3px;">{{ t('extractCenterLinesSetting.pickLine') }}</el-button>
        <el-button plain type="primary" @click="pickLine(true)" size="small"
          style="margin-top: 3px;">{{ t('extractCenterLinesSetting.pickLine3d') }}</el-button>
        <br />
        <el-button plain type="primary" @click="splitCenterLine()" size="small"
          style="margin-top: 3px;">{{ t('extractCenterLinesSetting.splitCenterLine') }}</el-button>
        <el-button plain type="primary" @click="mergeCenterLine()" size="small"
          style="margin-top: 3px;">{{ t('extractCenterLinesSetting.mergeCenterLine') }}</el-button>
        <br />
        <el-button plain type="primary" @click="viewCenterData()" size="small"
          style="margin-top: 3px;">{{ t('extractCenterLinesSetting.viewCenterData') }}</el-button>
        <el-divider>{{ t('extractCenterLinesSetting.coordElevation') }}</el-divider>
        <el-button plain type="primary" @click="autoFindElevation()" size="small" >{{ t('extractCenterLinesSetting.autoFindElevation') }}</el-button>
        <el-button plain type="primary" @click="addElevation()" size="small" >{{ t('extractCenterLinesSetting.addElevation') }}</el-button>
        <br />
        <el-button plain type="primary" @click="deleteElevation()" size="small"  style="margin-top: 3px;">{{ t('extractCenterLinesSetting.deleteElevation') }}</el-button>
        <el-button plain type="primary" @click="deleteManualElevation()" size="small"  style="margin-top: 3px;">{{ t('extractCenterLinesSetting.deleteManualElevation') }}</el-button>
        <br />
        <el-button plain type="primary" @click="autoSetElevation()" size="small"  style="margin-top: 3px;">{{ t('extractCenterLinesSetting.autoSetElevation') }}</el-button>
        <el-divider>{{ t('extractCenterLinesSetting.effect') }}</el-divider>
        <el-button plain type="primary" @click="threePipeLine()"
          size="small">{{ t('extractCenterLinesSetting.threePipeLine') }}</el-button>
          <br />
          <el-button plain type="primary" @click="stretchCenterLine()" style="margin-top: 3px;"
          size="small">{{ t('extractCenterLinesSetting.stretchEffect') }}</el-button>
        <el-button plain type="primary" @click="removeStretchCenterLine()" style="margin-top: 3px;"
          size="small">{{ t('extractCenterLinesSetting.removeStretch') }}</el-button>
        <el-divider>{{ t('extractCenterLinesSetting.baseMap') }}</el-divider>
        <el-form-item :label="t('extractCenterLinesSetting.mapOpacity')" style="margin-top: 10px;">
          <el-slider v-model="mapOpacity" @change="() => setMapRasterLayerStyle(map, { rasterOpacity: mapOpacity })"
            :min="0" :max="1" :step="0.1" show-input />
        </el-form-item>


        <el-divider>{{ t('extractCenterLinesSetting.parallelDistance') }}</el-divider>
        <div v-for="(pair, index) in formData.spaceDistancePairs" :key="index" class="distance-pair">
          <div class="pair-header">
            <span>{{ t('extractCenterLinesSetting.distancePair') }} #{{ index + 1 }}</span>
            <el-button v-if="formData.spaceDistancePairs.length > 1" type="danger" size="small"
              @click="removeDistancePair(index)" style="margin-left: 8px;">
              {{ t('extractCenterLinesSetting.delete') }}
            </el-button>
          </div>
          <el-form-item :label="t('extractCenterLinesSetting.minDistance')">
            <el-input-number v-model="pair.min" :precision="2" :step="0.1" :min="0" controls-position="right"
              style="width: 120px;"/>
            <el-button size="small" @click="() => measureDistance(pair, 'min')">{{ t('extractCenterLinesSetting.pickDist') }}</el-button>
          </el-form-item>
          <el-form-item :label="t('extractCenterLinesSetting.maxDistance')">
            <el-input-number v-model="pair.max" :precision="2" :step="0.1" :min="pair.min" controls-position="right"
              style="width: 120px;" />
            <el-button size="small" @click="() => measureDistance(pair, 'max')">{{ t('extractCenterLinesSetting.pickDist') }}</el-button>
          </el-form-item>
        </div>
        <el-button type="primary" size="small" @click="addDistancePair" style="margin-bottom: 16px;">
          {{ t('extractCenterLinesSetting.addDistancePair') }}
        </el-button>
        <el-button size="small" @click="autoSetOtherDistance" style="margin-bottom: 16px;">
          {{ t('extractCenterLinesSetting.autoSetOtherDistance') }}
        </el-button>
        <el-divider>{{ t('extractCenterLinesSetting.numericParams') }}</el-divider>
        <el-form-item :label="t('extractCenterLinesSetting.maxCenterMergeDistance')">
          <el-input-number v-model="formData.maxCenterMergeDistance" :precision="1" :step="1" :min="0"
            controls-position="right"  style="width: 80px;"/>
          <el-button size="small" @click="() => measureDistance(formData, 'maxCenterMergeDistance')">{{ t('extractCenterLinesSetting.pickDist') }}</el-button>
        </el-form-item>
        <el-form-item :label="t('extractCenterLinesSetting.maxGapDistance')">
          <el-input-number v-model="formData.maxGapDistance" :precision="1" :step="1" :min="0"
            controls-position="right"  style="width: 115px;"/>
            <el-button size="small" @click="() => measureDistance(formData, 'maxGapDistance')">{{ t('extractCenterLinesSetting.pickDist') }}</el-button>
        </el-form-item>
        <el-form-item :label="t('extractCenterLinesSetting.minCenterDistance')">
          <el-input-number v-model="formData.minCenterDistance" :precision="2" :step="0.1" :min="0"
            controls-position="right"  style="width: 90px;"/>
            <el-button size="small" @click="() => measureDistance(formData, 'minCenterDistance')">{{ t('extractCenterLinesSetting.pickDist') }}</el-button>
        </el-form-item>
        <el-form-item :label="t('extractCenterLinesSetting.collinearTolerance')">
          <el-input-number v-model="formData.collinearTolerance" :precision="2" :step="0.1" :min="0"
            controls-position="right"  style="width: 100px;"/>
            <el-button size="small" @click="() => measureDistance(formData, 'collinearTolerance')">{{ t('extractCenterLinesSetting.pickDist') }}</el-button>
        </el-form-item>
        <el-form-item :label="t('extractCenterLinesSetting.duplicateTolerance')">
          <el-input-number v-model="formData.duplicateTolerance" :precision="2" :step="0.1" :min="0"
            controls-position="right" style="width: 100px;" />
          <el-button size="small" @click="() => measureDistance(formData, 'duplicateTolerance')">{{ t('extractCenterLinesSetting.pickDist') }}</el-button>
        </el-form-item>
        <el-form-item :label="t('extractCenterLinesSetting.numDecimalDigits')">
          <el-input-number v-model="formData.numDecimalDigits" :precision="0" :step="1" :min="0" :max="10"
            controls-position="right" />
        </el-form-item>
        <el-form-item :label="t('extractCenterLinesSetting.minDlMinRatio')">
          <el-input-number v-model="formData.minDlMinRatio" :precision="3" :step="0.001" :min="0" :max="1"
            controls-position="right" />
        </el-form-item>
        <el-form-item :label="t('extractCenterLinesSetting.paralleSlopeAngleTolerance')">
          <el-input-number v-model="formData.paralleSlopeAngleTolerance" :precision="2" :step="0.1" :min="0" :max="90"
            controls-position="right" />
        </el-form-item>
        <el-form-item :label="t('extractCenterLinesSetting.mergeSlopeAngleTolerance')">
          <el-input-number v-model="formData.mergeSlopeAngleTolerance" :precision="1" :step="1" :min="0" :max="90"
            controls-position="right" />
        </el-form-item>
       

        <el-divider>{{ t('extractCenterLinesSetting.processOptions') }}</el-divider>
        <el-form-item :label="t('extractCenterLinesSetting.bConnectGrapLine')">
          <el-switch v-model="formData.bConnectGrapLine" />
        </el-form-item>
        <el-form-item :label="t('extractCenterLinesSetting.bMergeNode')">
          <el-switch v-model="formData.bMergeNode" />
        </el-form-item>
        <el-form-item :label="t('extractCenterLinesSetting.bFilterShortLine')">
          <el-switch v-model="formData.bFilterShortLine" />
        </el-form-item>
        <el-form-item :label="t('extractCenterLinesSetting.bMergeLine')">
          <el-switch v-model="formData.bMergeLine" />
        </el-form-item>
        <el-form-item :label="t('extractCenterLinesSetting.bCenterGeoJson')">
          <el-switch v-model="formData.bCenterGeoJson" />
        </el-form-item>
        <el-form-item :label="t('extractCenterLinesSetting.bSaveParalleLineJson')">
          <el-switch v-model="formData.bSaveParalleLineJson" />
        </el-form-item>
        <el-form-item :label="t('extractCenterLinesSetting.bExtractLines')">
          <el-switch v-model="formData.bExtractLines" />
        </el-form-item>
      </el-form>
    </div>
  </div>
</template>


<style scoped>
.extract-center-setting-form {
  position: absolute;
  top: 0;
  right: 0;
  width: 330px;
  height: 520px;
  background-color: white;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
  z-index: 1000;
  padding: 0;
}

.title-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  cursor: move;
  user-select: none;
  padding: 8px;
  background-color: #f5f7fa;
  border-bottom: 1px solid #e4e7ed;
  width: 100%;
  box-sizing: border-box;
}

.form-container {
  height: 450px;
  overflow-y: auto;
  padding: 10px;
}

.el-button:hover {
  color: #000 !important;
}

.distance-pair {
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  padding: 12px;
  margin-bottom: 12px;
  background-color: #f8f9fa;
}

.pair-header {
  display: flex;
  align-items: center;
  margin-bottom: 8px;
  font-weight: bold;
  color: #606266;
}

.distance-pair .el-form-item {
  margin-bottom: 12px;
}

.distance-pair:last-child {
  margin-bottom: 8px;
}
</style>
