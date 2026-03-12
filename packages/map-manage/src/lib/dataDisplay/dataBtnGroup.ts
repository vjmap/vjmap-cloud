import vjmap, { Map, Marker, Polyline, Polygon, GeoBounds, IConditionQueryFeatures } from 'vjmap'
import { clearHighlight, getHighlightEntities } from '../highlight';
import { changeActionUiStatus, doAction } from '../mapAction';
import { getMapSnapPoints } from '../snap';
import { dialog } from '~/lib/dialog';
import RandomData from '~/views/Dialog/randomData.vue'
import { showError } from '~/utils/ui';
import { sleep } from '~/utils/ui';
import { i18n } from '~/i18n';
const t = (key: string) => i18n.global.t(key) as string;
const newRandomData = async (map: Map, editor: any, btnCtx?: any) => {
    let res = await dialog({
        is: RandomData,
        props: {
            bounds: map.getGeoBounds(0.6).toString()
        },
        showBtn: false,
    })
    if (res && res.cancel) return;
    const mapBounds = GeoBounds.fromString(res.bounds);
    const pointCount = +res.pointCount;
    const maxLineCount =  +res.maxLineCount;
    const maxPointCount = +res.maxPointCount;
    const maxPolygonCount = +res.maxPolygonCount;
    const maxPolygonPointCount = +res.maxPolygonPointCount;
    const jsonFormat = res.jsonFormat;
    
    let FeatureCollection: any = {
        type: "FeatureCollection",
	    features: []
    };
    
    if (pointCount > 0) {
        let coll = mapBounds.randomGeoJsonPointCollection(Math.max(pointCount, 2));
        if (pointCount == 1) {
            // @ts-ignore
            FeatureCollection.features.push(coll.features[0]);
        } else {
            // @ts-ignore
            FeatureCollection.features.push(...coll.features);
        }
        
    }
    if (maxLineCount > 0) {
        let coll = mapBounds.randomGeoJsonLineCollection(maxLineCount, maxPointCount);
        // @ts-ignore
        FeatureCollection.features.push(...coll.features);
    }
    if (maxPolygonCount > 0) {
        let coll = mapBounds.randomGeoJsonPolygonCollection(maxPolygonCount, maxPolygonPointCount);
        // @ts-ignore
        FeatureCollection.features.push(...coll.features);
    }
    if (!jsonFormat) {
        // 转为数组
        let features = FeatureCollection.features.map((f: any) => f.geometry.coordinates);
        editor.setValue(JSON.stringify(features, null, 4))
    } else {
        editor.setValue(JSON.stringify(FeatureCollection, null, 4))
    }
    
}

const pickPoints = async (map: Map, editor: any, btnCtx?: any) => {
    // 在地图上拾取点
    let result = await doAction(async () => {
        await changeActionUiStatus({
            message: t("dataDisplayPick.pickPoint"),
            disableButtons: true
        })

        let snapObj = {}; // 设置的捕捉的实体
        getMapSnapPoints(map, snapObj);
        let features = [];
        let tempMarkers: Array<Marker> = [];
        while(true) {
            let point = await vjmap.Draw.actionDrawPoint(map, {
                api: {
                    getSnapFeatures: snapObj //要捕捉的数据项在后面，通过属性features赋值
                },
                contextMenu: (e: any) => {
                    // 给地图发送Enter键消息即可取消，模拟按Enter键
                    map.fire("keyup", {keyCode:13})
                }
            }) as any;
            if (point.cancel) {
                break;
            }
            features.push(...point.features);

            let marker = new Marker();
            marker.setLngLat(point.features[0].geometry.coordinates).addTo(map);
            tempMarkers.push(marker);
        }
        // 清空临时的
        for(let m of tempMarkers) {
            m.remove();
        }
        tempMarkers = [];

        await changeActionUiStatus({
            message: "",
            disableButtons: false
        });

        // 转成地理坐标
        return map.fromLngLat({
            type: "FeatureCollection",
            features: features
        });
    });
    if (result.sel == "ok") {
        editor.setValue(JSON.stringify(result.result, null, 4))
    }
}


const pickLines = async (map: Map, editor: any, btnCtx?: any) => {
    // 图上绘制线
    let result = await doAction(async () => {
        await changeActionUiStatus({
            message: t("dataDisplayPick.drawLine"),
            disableButtons: true
        })

        let snapObj = {}; // 设置的捕捉的实体
        getMapSnapPoints(map, snapObj);
        let features = [];
        let tempPolylines: Array<Polyline> = [];
        while(true) {
            let line = await vjmap.Draw.actionDrawLineSting(map, {
                api: {
                    getSnapFeatures: snapObj //要捕捉的数据项在后面，通过属性features赋值
                },
                contextMenu: (e: any) => {
                    // 给地图发送Enter键消息即可取消，模拟按Enter键
                    map.fire("keyup", {keyCode:13})
                }
            }) as any;
            if (line.cancel) {
                break;
            }
            features.push(...line.features);

            let polyline = new vjmap.Polyline({
                data: line.features[0].geometry.coordinates,
                lineColor: vjmap.randomColor(),
                lineWidth: 5,
                isHoverPointer: true,
                isHoverFeatureState: false
            });
            polyline.addTo(map);
            tempPolylines.push(polyline)
            await sleep(500) // 防止双击结束时误多点了几个点被当前下一次的起点了
        }
      
        // 清空临时的
        for(let m of tempPolylines) {
            m.remove();
        }
        tempPolylines = [];


        await changeActionUiStatus({
            message: "",
            disableButtons: false
        });

        // 转成地理坐标
        return map.fromLngLat({
            type: "FeatureCollection",
            features: features
        });
    });
    if (result.sel == "ok") {
        editor.setValue(JSON.stringify(result.result, null, 4))
    }
}


const pickPolygons = async (map: Map, editor: any, btnCtx?: any) => {
    // 图上绘制多边形
    let result = await doAction(async () => {
        await changeActionUiStatus({
            message: t("dataDisplayPick.drawPolygon"),
            disableButtons: true
        })

        let snapObj = {}; // 设置的捕捉的实体
        getMapSnapPoints(map, snapObj);
        let features = [];
        let tempPolygons: Array<Polygon> = [];
        while(true) {
            let poly = await vjmap.Draw.actionDrawPolygon(map, {
                api: {
                    getSnapFeatures: snapObj //要捕捉的数据项在后面，通过属性features赋值
                },
                contextMenu: (e: any) => {
                    // 给地图发送Enter键消息即可取消，模拟按Enter键
                    map.fire("keyup", {keyCode:13})
                }
            }) as any;
            if (poly.cancel) {
                break;
            }
            features.push(...poly.features);

            let polygon = new vjmap.Polygon({
                data: poly.features[0].geometry.coordinates[0],
                fillColor: vjmap.randomColor(),
                fillOpacity: 0.6,
                fillOutlineColor: "#f00",
                isHoverPointer: true,
                isHoverFeatureState: false
            });
            polygon.addTo(map);
            tempPolygons.push(polygon)
            await sleep(500) // 防止双击结束时误多点了几个点被当前下一次的起点了
        }
      
        // 清空临时的
        for(let m of tempPolygons) {
            m.remove();
        }
        tempPolygons = [];


        await changeActionUiStatus({
            message: "",
            disableButtons: false
        });

        // 转成地理坐标
        return map.fromLngLat({
            type: "FeatureCollection",
            features: features
        });
    });
    if (result.sel == "ok") {
        editor.setValue(JSON.stringify(result.result, null, 4))
    }
}
const selectFeaturesUseGeomCoord = async (map: Map, editor: any, btnCtx?: any) => {
    return await selectFeatures(map, editor, btnCtx, true)
}

const selectFeaturesUsePositionCoord = async (map: Map, editor: any, btnCtx?: any) => {
    return await selectFeatures(map, editor,btnCtx, false)
}

export const selectFeatures = async (map: Map, editor: any, btnCtx?: any, useGeomCoord?: boolean, queryParam?: IConditionQueryFeatures) => {
    if (map.getService().currentMapParam()?.mapopenway == vjmap.MapOpenWay.Memory) {
        showError("内存打开模式不支持框选实体，请切换至几何栅格或几何矢量方式打开图形");
        return;
    }
    let isPointSel = btnCtx && btnCtx.selectionMode === "point" 
    let isPolygonSel = btnCtx && btnCtx.selectionMode === "polygon" 
    // 在地图上拾取点
    let result = await doAction(async () => {
        await changeActionUiStatus({
            message: `请在图上${isPointSel ? "点击" : "绘制矩形(正选或反选)"}选择图上实体, 按右键 或回车 或 ESC 键退出选择!`,
            disableButtons: true
        })

        let snapObj = {}; // 设置的捕捉的实体
        getMapSnapPoints(map, snapObj);
        let features = [];
        let idSet = new Set();
        while(true) {
            let co;
            if (isPointSel) {
                let drawPoint = await vjmap.Draw.actionDrawPoint(map, {
                    api: {
                        getSnapFeatures: snapObj //要捕捉的数据项在后面，通过属性features赋值
                    },
                    contextMenu: (e: any) => {
                        // 给地图发送Enter键消息即可取消，模拟按Enter键
                        map.fire("keyup", {keyCode:13})
                    }
                }) as any;
                if (drawPoint.cancel) {
                    break;
                }
                // 构造成四个一样的点，这样可以和矩形一样，统一调用 下面的接口
                co = [drawPoint.features[0].geometry.coordinates, drawPoint.features[0].geometry.coordinates, drawPoint.features[0].geometry.coordinates, drawPoint.features[0].geometry.coordinates]
            } else if (isPolygonSel) {
                let drawPolygon = await vjmap.Draw.actionDrawPolygon(map, {
                    api: {
                        getSnapFeatures: snapObj //要捕捉的数据项在后面，通过属性features赋值
                    },
                    contextMenu: (e: any) => {
                        // 给地图发送Enter键消息即可取消，模拟按Enter键
                        map.fire("keyup", {keyCode:13})
                    }
                }) as any;
                if (drawPolygon.cancel) {
                    break;
                }
                co = drawPolygon.features[0].geometry.coordinates[0];
            }
            else {
                let drawRect = await vjmap.Draw.actionDrawRectangle(map, {
                    api: {
                        getSnapFeatures: snapObj //要捕捉的数据项在后面，通过属性features赋值
                    },
                    contextMenu: (e: any) => {
                        // 给地图发送Enter键消息即可取消，模拟按Enter键
                        map.fire("keyup", {keyCode:13})
                    }
                }) as any;
                if (drawRect.cancel) {
                    break;
                }
                co = drawRect.features[0].geometry.coordinates[0];

            }
            co = map.fromLngLat(co);
            let bounds;
            if (isPolygonSel) {
                bounds = co.map((c: any) => [c.x, c.y])
            } else {
                bounds = [co[0].x, co[0].y, co[2].x, co[1].y]
            }
            let geom = await getHighlightEntities(map, bounds, useGeomCoord, queryParam);

            for(let k = 0; k < geom.geometries.length; k++ ) {
                let p = { ... geom.properties[k]};
                let id = p.id;
                if (idSet.has(id)) continue;
                idSet.add(id);
                let g = geom.geometries[k];
                delete p.geom;
                delete p.geojson;
                delete p.envelop;
                features.push({
                    id: id,
                    type: "Feature",
                    properties: p,
                    geometry: g
                })
            }
        }

        // 清空之前临时高亮和实体
        clearHighlight(map);
      
        await changeActionUiStatus({
            message: "",
            disableButtons: false
        });

        // 转成地理坐标
        return map.fromLngLat({
            type: "FeatureCollection",
            features: features
        });
    });
    if (result.sel == "ok") {
        if (editor) editor.setValue(JSON.stringify(result.result, null, 4))
        return result.result;
    }
    return null;
}

export const useData = () => {
    return {
        dataButtons: [
            {
                name: i18n.global.t('dataDisplayDlg.randomData'),
                click: newRandomData
            },
            {
                name: i18n.global.t('dataDisplayDlg.pickPoint'),
                click: pickPoints
            },
            {
                name: i18n.global.t('dataDisplayDlg.collectLine'),
                click: pickLines
            },
            {
                name: i18n.global.t('dataDisplayDlg.collectPolygon'),
                click: pickPolygons
            },
            {
                name: i18n.global.t('dataDisplayDlg.selectEntityPosition'),
                click: selectFeaturesUsePositionCoord
            },
            {
                name: i18n.global.t('dataDisplayDlg.selectEntityGeom'),
                click: selectFeaturesUseGeomCoord
            }
        ]
    }
}