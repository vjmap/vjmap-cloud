import vjmap, { GeoBounds, Map, GeoPoint, DivOverlay } from "vjmap";
import { MapGenerator } from "##/shared/mapExport";
import { sleep } from "./ui";
import { ElMessage } from "element-plus";
import vjcommon from "vjcommon";
import { i18n } from "~/i18n";

const t = (key: string, params?: Record<string, string | number>) => i18n.global.t(key, params) as string;

export const captureMapScreen = async (
  map: Map,
  imgWidth?: number,
  maxWidth?: number
) => {
  maxWidth = maxWidth ?? 300;
  let canvas = map.getCanvas();
  let canvasWH = Math.min(canvas.width, canvas.height, imgWidth ?? 300);
  var mapGen = new MapGenerator(map as any, [canvasWH, canvasWH]);
  let base64 = await mapGen.toBase64(maxWidth);
  return base64;
};

export const waitSourceLoaded = async (map: Map, sourceId: string) => {
  return new Promise(async (resolve, reject) => {
    let i;
    for (i = 0; i < 300; i++) {
      if (map.isSourceLoaded(sourceId) && map.isStyleLoaded()) {
        resolve(true);
        break;
      }
      await sleep();
    }
    if (i >= 300) reject("timeout");
  });
};

export const createDivSvg = (
  map: Map,
  eleId: string,
  pt1: GeoPoint,
  pt2: GeoPoint,
  width: number,
  height: number,
  svg: string
) => {
  svg = svg.substring(svg.indexOf("<desc>"));
  const div = document.createElement("div");
  div.id = eleId;
  div.innerHTML = `
        <svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMinYMin meet" version="1.1" xmlns="http://www.w3.org/2000/svg">
            ${svg}
        </svg>
    `;
  div.style.position = "absolute";
  div.style.pointerEvents = "none";
  div.style.width = width + "px";
  div.style.height = height + "px";
  //div.style.opacity = '0.8';

  const divOverlay = new DivOverlay({
    bounds: [
      [pt1.x, pt2.y],
      [pt1.x, pt1.y],
      [pt2.x, pt1.y],
      [pt2.x, pt2.y],
    ],
    element: div,
    width: width,
    height: height,
    updateDivSize: true, // 如果svg需要放大，需要加此参数
  });
  divOverlay.addTo(map);
  return divOverlay;
};

export const flashPos = (map: Map, bounds: GeoBounds) => {
  return new Promise((resolve) => {
    const routePath = [];
    routePath.push(bounds.min);
    routePath.push(vjmap.geoPoint([bounds.max.x, bounds.min.y]));
    routePath.push(bounds.max);
    routePath.push(vjmap.geoPoint([bounds.min.x, bounds.max.y]));
    routePath.push(bounds.min);
    let geoLineDatas = [];
    geoLineDatas.push({
      points: map.toLngLat(routePath),
      properties: {
        opacity: 1.0,
      },
    });

    let polylines = new vjmap.Polyline({
      data: geoLineDatas,
      lineColor: "yellow",
      lineWidth: 3,
      lineOpacity: ["get", "opacity"],
      isHoverPointer: false,
      isHoverFeatureState: false,
    });
    polylines.addTo(map);

    vjmap.createAnimation({
      from: 1,
      to: 10,
      duration: 1000,
      onUpdate: (e: any) => {
        const data = polylines.getData();
        // @ts-ignore
        data.features[0].properties.opacity = parseInt(e) % 2 ? 1.0 : 0;
        polylines.setData(data);
      },
      onStop: () => {
        polylines.remove();
        resolve({});
      },
      onComplete: () => {
        polylines.remove();
        resolve({});
      },
    });
  });
};

export function addMapContextMenu(map: Map) {
  // 选中的图标，也可以直接指定src路径
  const checkIcon =
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAAXNSR0IArs4c6QAAANpJREFUOE9jZKAQMFKon2FgDKjZHVHf4rqiEeR6kl1QuzOyn+E/4/lmj2WLSDagekdkASMjg1aL+/I0WNgR7YLaHRG2/xgZYlrdV6QjBzzRBtTsijzzl4nVvd1l0VucBtTsjlz5/z/jt1a3ZYnIimp2RZ7//+9fQ6vHyo3o0Q53Qc32CAcGpv88DIxMxQyMDB9aXJcHghTX7IxcyMjAeLTZfdksbGkGqxdqdkUuZ2BgkPjPyDCFgeG/W6srqr+JCoPqXZG9jAwM9iyszy0aHA/8wZViiQ7EYWwAAPShQBF/1IlVAAAAAElFTkSuQmCC";
  map.setMenu((event) => {
    return new vjmap.ContextMenu({
      event: event.originalEvent,
      theme: "dark", //light
      width: "250px",
      items: [
        {
          type: "custom",
          markup: `<span style="color: #ffff00; padding-left: 30px">${t("mapContextMenu.menuDemo")}</span>`,
        },
        {
          type: "multi",
          items: [
            {
              label: t("mapContextMenu.fitBounds"),
              onClick: () => {
                map.fitMapBounds();
              },
            },
            {
              label: t("mapContextMenu.noRotate"),
              onClick: () => {
                map.setBearing(0);
              },
            },
            {
              label: t("mapContextMenu.noPitch"),
              onClick: () => {
                map.setPitch(0);
              },
            },
          ],
        },
        {
          label: t("mapContextMenu.getCoord"),
          onClick: () => {
            let point = map.fromLngLat(event.lngLat);
            ElMessage({
              type: "info",
              message: t("mapContextMenu.currentCoord", { x: point.x.toFixed(2), y: point.y.toFixed(2) }),
            });
          },
        },
        {
          label: t("mapContextMenu.removeOverlays"),
          onClick: () => {
            map.removeMarkers();
            map.removePopups();
            map.fire("removeDrawbar"); //把控件关了
            // 把所有绘图图层删除了
            // @ts-ignore
            const controls = map._controls;
            for (let k = controls.length - 1; k >= 0; k--) {
              if (controls[k] instanceof vjmap.Draw.Tool) {
                map.removeControl(controls[k]);
              }
            }
            let sources = map.getStyle().sources;

            for (let item in sources) {
              if (
                item != "highlight-source" &&
                sources[item].type == "geojson"
              ) {
                // 只是把类型为geojson的移除了。同时点击高亮的图层不要删除了
                map.removeSourceEx(item);
              }
            }
          },
        },
        {
          label: t("mapContextMenu.removeMinimap"),
          onClick: () => {
            // 把所有绘图图层删除了
            // @ts-ignore
            const controls = map._controls;
            for (let k = controls.length - 1; k >= 0; k--) {
              if (controls[k] instanceof vjmap.MiniMapControl) {
                map.removeControl(controls[k]);
                break;
              }
            }
          },
        },
        { type: "seperator" },
        {
          type: "submenu",
          label: t("mapContextMenu.mapZoom"),
          items: [
            {
              label: t("mapContextMenu.zoomIn"),
              onClick: () => {
                map.setZoom(map.getZoom() + 1);
              },
            },
            {
              label: t("mapContextMenu.zoomOut"),
              onClick: () => {
                map.setZoom(map.getZoom() - 1);
              },
              enabled: map.getZoom() - 1 > 0,
            },
            {
              label: t("mapContextMenu.zoomMin"),
              onClick: () => {
                map.setZoom(0);
              },
            },
            {
              label: t("mapContextMenu.flyTo"),
              onClick: () => {
                map.flyTo({
                  center: event.lngLat,
                  pitch: 60,
                  zoom: 5,
                });
              },
            },
          ],
        },
        {
          type: "hovermenu",
          label: t("mapContextMenu.mapSettings"),
          items: [
            {
              label: t("mapContextMenu.doubleClickZoom"),
              icon: map.doubleClickZoom.isEnabled() ? checkIcon : "",
              onClick: () => {
                if (map.doubleClickZoom.isEnabled()) {
                  map.doubleClickZoom.disable();
                } else {
                  map.doubleClickZoom.enable();
                }
              },
            },
            {
              label: t("mapContextMenu.allowRotate"),
              icon: map.dragRotate.isEnabled() ? checkIcon : "",
              onClick: () => {
                if (map.dragRotate.isEnabled()) {
                  map.dragRotate.disable();
                } else {
                  map.dragRotate.enable();
                }
              },
            },
            {
              label: t("mapContextMenu.allowPitch"),
              icon: map.getMaxPitch() != 0 ? checkIcon : "",
              onClick: () => {
                if (map.getMaxPitch() == 0) {
                  map.setMaxPitch(85);
                } else {
                  map.setMaxPitch(0);
                }
              },
            },
          ],
        },
      ],
    });
  });
}

/**
 * 设置当前地图栅格底图样式
 * @param {object} options 其他参数，参数可选
 * @param {number} options.rasterOpacity 图片的不透明度，参数可选，取值范围为 0 ~ 1，默认值为 1
 * @param {number} options.rasterHueRotate 在色轮上旋转色相的角度，参数可选，默认值为 0，单位：角度
 * @param {number} options.rasterBrightnessMin 图片的最小亮度，参数可选，取值范围为 0 ~ 1，默认值为 0
 * @param {number} options.rasterBrightnessMax 图片的最大亮度，参数可选，取值范围为 0 ~ 1，默认值为 1
 * @param {number} options.rasterSaturation 图片的饱和度，参数可选，取值范围为 -1 ~ 1，默认值为 0
 * @param {number} options.rasterContrast 图片的对比度，参数可选，取值范围为 -1 ~ 1，默认值为 0
 */
export async function setMapRasterLayerStyle(map: Map, options: any) {
  options = options || {};
  if (map.hasVectorLayer()) return; // 如果是矢量图层，则不进行设置
  let svc = map.getService();
  let layerId = svc.rasterLayerId();
  if (options.rasterOpacity !== undefined)
    map.setRasterOpacity(layerId, options.rasterOpacity);
  if (options.rasterHueRotate !== undefined)
    map.setRasterHueRotate(layerId, options.rasterHueRotate);
  if (options.rasterBrightnessMin !== undefined)
    map.setRasterBrightnessMin(layerId, options.rasterBrightnessMin);
  if (options.rasterBrightnessMax !== undefined)
    map.setRasterBrightnessMax(layerId, options.rasterBrightnessMax);
  if (options.rasterSaturation !== undefined)
    map.setRasterSaturation(layerId, options.rasterSaturation);
  if (options.rasterContrast !== undefined)
    map.setRasterContrast(layerId, options.rasterContrast);
}

export const open3dMap = (item: any, app: any) => {
  let mapopenway = vjmap.MapOpenWay.GeomRender;
  if (item.curMapOpenway == '内存') {
      mapopenway = vjmap.MapOpenWay.Memory;
   } 
    let workspace = "";
    if (app.curWorkspace) {
      workspace = `&workspace=${app.curWorkspace}`
    }
  
    let param: Record<string, any> = {};
    param["map2d"] = false ;
    param["mapid"] = item.mapId;
    param["version"] = item.curVersion;
    if (item.dataId) {
      param["dataId"] = item.dataId;
    }
     if (app.curWorkspace) {
        param['workspace'] = app.curWorkspace;
    }
    param["mapopenway"] = mapopenway;
    param["darkTheme"] = !app.lightTheme ;
    if (!app.lightTheme) {
        param["background"] = "022B4F"
    }
    param["gridHelper"] = true;
    param["showMousePositionControl"] = true;
    param["showBaseMap"] = true;
    param["showVertexColors"] = false;
    param["showWireframe"] = false;
   

    let href = window.location.origin + window.location.pathname;
    if (href.indexOf("vjmap.com") >= 0) {
      href = "https://vjmap.com/effect/view3d/";

    } else {
      href = href.replace("cloud", "view3d");
      param['serviceUrl'] = app.serviceUrl;
      param['accessToken'] = app.accessToken;
    }
    let urlParam = Object.keys(param).map(item => item + "=" + param[item]).join("&");
    href += "?" + urlParam;
    window.open(href,'_blank')
    
}

export function isNumeric(value: string) {
  const regex = /^[0-9]*\.?[0-9]+$/; // 匹配数字和一个小数点的模式
  return regex.test(value);
}
/**
 * 采集三维多段线
 * @param {object} options 参数
 * @param {number} options.searchRadiusRatio 搜索文字范围半径倍数，默认2
 * @param {boolean} isSnap 是否启用捕捉绘制的点, 默认true
 * @param {boolean} isSnapMap 是否启用捕捉图上的点 默认false
 * @param {Function} selectSuggestionValue 选择建议值
 * @param {boolean} is2dline 是否采集2D线，默认false
 * @example
 * // 采集三维多段线
 * await pick3dPolylines();
 */
export async function pick3dPolylines(map: Map, options: any) {
  // --采集三维线--采集时可自动搜索文字获取当前点的高程值
  options = options || {};
  let mapAllTexts: any;
  let textMeanHeight = 0; // 图中文字平均高
  const getAllTexts = async () => {
    if (mapAllTexts) return mapAllTexts; // 如果获取过了
    let res = await getMapAllTexts(map);
    if (res) {
      mapAllTexts = res.texts;
      textMeanHeight = res.textMeanHeight;
    }
    return mapAllTexts;
  };

 

  let snapObj: any = {};
  const collect3Dlines = async () => {
    // 给地图发送ESC键消息即可取消，模拟按ESC键，如果之前在采集，先取消之前的
    map.fire("keyup", { keyCode: 27 });
    map.logInfo("请在图上采集线，按回车键或右键菜单里确认结束");
    let elevations: number[] = [];
    if (options.isSnapMap && !snapObj.features) {
      // @ts-ignore
      vjcommon.getMapSnapPoints(map, snapObj);
    }
    if (options.isSnap !== false) {
      // 把绘制的线加进捕捉
      snapObj.features = snapObj.features || [];
      let draw = map.getDrawLayer();
      let drawGeoJson = draw.getAll();
      drawGeoJson.features.forEach((feature: any) => {
        snapObj.features.push({
          type: "Feature",
          geometry: {
            type: "LineString",
            coordinates: feature.geometry.coordinates,
          },
        });
      });
    }
    let line = await vjmap.Draw.actionDrawLineSting(map, {
      snap: options.isSnap === false ? false : true,
      api: {
        getSnapFeatures: snapObj,
      },
      updatecoordinate: async (e: any) => {
        if (!e.lnglat) return;
        if (e.isClick && !options.is2dline) {
          let curIdx = e.feature.coordinates.length - 1;
          const co = map.fromLngLat(e.feature.coordinates[curIdx]);
          // 获取当前点旁边所有的文字
          let allTexts = await getAllTexts();
          let radius = textMeanHeight * (options.searchRadiusRatio || 2); // 以文字平均高度的2倍做为搜索距离 这个数值根据实际情况调节
          // 先根据是否是数字，再根据距离过滤

          let texts = allTexts
            .filter((item: any) => isNumeric(item.text) && item.text.indexOf(".") > 0)
            .filter(
              (item: any) =>
                vjmap.geoPoint(co).distanceTo(item.position) <= radius
            );

          texts = texts.sort((a: any, b: any) => {
            const distA = vjmap.geoPoint(co).distanceTo(a.position);
            const distB = vjmap.geoPoint(co).distanceTo(b.position);
            return distA - distB;
          });
          texts = texts.map((t: any) => t.text); // 只获取内容
          // 去重但保持原顺序
          texts = texts.filter(
            (value: string, index: number) => texts.indexOf(value) === index
          );
          // 弹出输入框，并获取用户输入
          let res = await options.selectSuggestionValue(texts, {
            mustNumber: true,
            title: t("mapContextMenu.selectElevation"),
          });
          if (res.cancel) {
            // 取消采集
            map.fire("keyup", { keyCode: 27 });
            return;
          }
          let elevation = res.value;
          let z = 0;
          if (elevation) {
            z = +elevation;
            if (isNaN(z)) {
              z = 0;
            }
          }
          elevations.push(z);
        }
      },
      contextMenu: (e: any) => {
        new vjmap.ContextMenu({
          event: e.event.originalEvent,
          theme: "dark", //light
          width: "250px",
          items: [
            {
              label: t("mapContextMenu.confirm"),
              onClick: () => {
                map.fire("keyup", { keyCode: 13 });
              },
            },
            {
              label: t("mapContextMenu.cancel"),
              onClick: () => {
                map.fire("keyup", { keyCode: 27 });
              },
            },
            {
              label: t("mapContextMenu.deleteLastPoint"),
              onClick: () => {
                map.fire("keyup", { keyCode: 8 });
                elevations.pop();
              },
            },
            {
              label: t("mapContextMenu.end"),
              onClick: () => {
                // 给地图发送ESC键消息即可取消，模拟按ESC键
                map.fire("keyup", { keyCode: 27 });
              },
            },
          ],
        });
      },
    });
    if (line.cancel) {
      return; // 取消操作
    }

    let feature = line.features[0];
    if (options.is2dline) {
      feature.properties.typename = "2dpolyline";
    } else {
      feature.properties.elevations = elevations;
      feature.properties.typename = "3dpolyline";
    }
    feature.properties.line_width = 12;
    feature.properties.color = "#77ff00";
    feature.id = map.getDrawLayer().getAll().features.length  + vjmap.randInt(10000, 1000000);
    feature.properties.id = feature.id;
    map.getDrawLayer().add(feature);

    if (options.isSnap !== false) {
      // 把绘制的线加进捕捉
      snapObj.features = snapObj.features || [];
      snapObj.features.push({
        type: "Feature",
        geometry: {
          type: "LineString",
          coordinates: feature.geometry.coordinates,
        },
      });
    }
  };

  collect3Dlines();
}


export const getMapAllTexts = async (map: Map) => {
  let mapAllTexts: any;
  let textMeanHeight = 0; // 图中文字平均高
  let svc = map.getService();
  // 实体类型ID和名称映射
  const { entTypeIdMap } = await svc.getConstData();
  const getTypeNameById = (name: string) =>
    Object.keys(entTypeIdMap).find((e) => entTypeIdMap[e] === name);

  let queryTextEntTypeId = getTypeNameById("AcDbText"); // 单行文字
  let queryMTextEntTypeId = getTypeNameById("AcDbMText"); // 多行文字
  let queryAttDefEntTypeId = getTypeNameById("AcDbAttributeDefinition"); // 属性定义文字
  let queryAttEntTypeId = getTypeNameById("AcDbAttribute"); // 属性文字
  let query = await svc.conditionQueryFeature({
    condition: `name='${queryTextEntTypeId}' or name='${queryMTextEntTypeId}' or name='${queryAttDefEntTypeId}' or name='${queryAttEntTypeId}'`, // 只需要写sql语句where后面的条件内容,字段内容请参考文档"服务端条件查询和表达式查询"
    fields: "objectid,envelop,text",
    geom: true,
    limit: 100000, //设置很大，相当于把所有的文本都查出来。不传的话，默认只能取100条
  });
  if (query.error) {
    map.logInfo(query.error, "error");
    return;
  } else {
    mapAllTexts = [];
    textMeanHeight = 0;
    if (query.recordCount > 0) {
      for (let i = 0; i < query.recordCount; i++) {
        let bounds = map.getEnvelopBounds(query.result[i].envelop);
        let text = query.result[i].text;
        if (text.indexOf("\r\n") > 0) {
          text.split("\r\n").forEach((item: any) => {
            if (item != "") {
              mapAllTexts.push({
                position: bounds.center(),
                text: item,
              });
            }
          });
        } else {
          mapAllTexts.push({
            position: bounds.center(),
            text: text,
          });
        }

        textMeanHeight += bounds.height();
      }
      textMeanHeight = textMeanHeight / query.recordCount;
    }
  }
  return {
    texts: mapAllTexts,
    textMeanHeight: textMeanHeight,
  };
};

export const getMapAllCircles = async (map: Map, minRadius: number, maxRadius: number) => {
  let svc = map.getService();
  // 实体类型ID和名称映射
  const { entTypeIdMap } = await svc.getConstData();
  const getTypeNameById = (name: string) =>
    Object.keys(entTypeIdMap).find((e) => entTypeIdMap[e] === name);

  let circles: any[] = [];
  let queryCircleEntTypeId = getTypeNameById("AcDbCircle"); // 圆
 
  let query = await svc.conditionQueryFeature({
    condition: `name='${queryCircleEntTypeId}' AND n7 > ${minRadius} AND n7 < ${maxRadius}`, // 只需要写sql语句where后面的条件内容,字段内容请参考文档"服务端条件查询和表达式查询"
    fields: "objectid,envelop,radius",
    geom: true,
    limit: 100000, //设置很大，相当于把所有的文本都查出来。不传的话，默认只能取100条
  });
  if (query.error) {
    map.logInfo(query.error, "error");
    return;
  } else {
    
    if (query.recordCount > 0) {
      for (let i = 0; i < query.recordCount; i++) {
        let bounds = map.getEnvelopBounds(query.result[i].envelop);
        circles.push({
          position: bounds.center(),
          radius: query.result[i].radius,
          objectid: query.result[i].objectid,
        });
      }
    }
  }
  return circles;
};

// 获取选择对象的缩略图，返回图片的base64
export const getObjectsThumbnail = async (map: Map, objectIds: string[], bounds: GeoBounds, width: number, height: number) => {
  let svc = map.getService();
  let strObjectIds = objectIds.join("|") + "|";
  let style = await svc.createStyle({
      backcolor: 0xFFFFFF,
      expression: `if (not (gInObjectId in '${strObjectIds}')) gOutVisible:=0;`
  }, svc.currentMapParam()?.mapid, svc.currentMapParam()?.version);
  
  // 调整bounds，使其宽高比与width和height一致
  let boundsWidth = bounds.width();
  let boundsHeight = bounds.height();
  let boundsRatio = boundsWidth / boundsHeight;
  let targetRatio = width / height;

  if (Math.abs(boundsRatio - targetRatio) > 0.001) {
    let centerX = bounds.center().x;
    let centerY = bounds.center().y;
    if (boundsRatio > targetRatio) {
      // 当前范围太宽，需要增加高度
      let newHeight = boundsWidth / targetRatio;
      bounds = new GeoBounds(
        vjmap.geoPoint([bounds.min.x, centerY - newHeight / 2]),
        vjmap.geoPoint([bounds.max.x, centerY + newHeight / 2])
      );
    } else {
      // 当前范围太高，需要增加宽度
      let newWidth = boundsHeight * targetRatio;
      bounds = new GeoBounds(
        vjmap.geoPoint([centerX - newWidth / 2, bounds.min.y]),
        vjmap.geoPoint([centerX + newWidth / 2, bounds.max.y])
      );
    }
  }
  bounds = bounds.scale(1.01);
  let wmsUrl = await svc.wmsTileUrl({
    mapid: svc.currentMapParam()?.mapid,
    version: svc.currentMapParam()?.version,
    layers: style.stylename,
    width: width,
    height: height,
    backgroundColor: 'rgba(255,255,255)',
    bbox: bounds.toString(),
    srs: "",
  });
  
  try {
    // 获取图像并转换为base64
    const response = await fetch(wmsUrl);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const blob = await response.blob();
    
    // 将blob转换为base64
    const base64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        // 返回base64字符串（包含data:image/png;base64,前缀）
        resolve(result);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
    
    return base64;
  } catch (error) {
    console.error('Error fetching image or converting to base64:', error);
    throw error;
  } finally {
    // 只临时获取缩略图，获取后删除样式
    await svc.cmdDeleteStyle({
      styleid: style.stylename,
      mapid: svc.currentMapParam()?.mapid,
      version: svc.currentMapParam()?.version,
      onlycleardata: false
    });
  }
}
