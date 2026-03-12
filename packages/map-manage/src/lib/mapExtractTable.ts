import vjmap, { Map, Draw, IWmsTileUrl } from 'vjmap'
import { ElMessage } from 'element-plus';
import { showError } from '~/utils/ui';
import { dialog } from '~/lib/dialog';
import ExtractTable from '~/views/Dialog/ExtractTable.vue'
import { getMapSnapPoints } from './snap';
import TableInfoPopup from "~/views/TableInfoPopup.vue"
import { createApp } from "vue";
import { VueCompControl } from './vueCompControl';


let drawDebugSourceIdSet = new Set(); // 把调试绘制的sourceid记下来，下次的时候先清空
export async function extractMapTable(map: Map, isAuto?: boolean) {
  
    let strBounds;
    if (!isAuto) {
        // 如果是手动，先在图中选择一个区域
        if (map.logInfo) map.logInfo("请先选择表格所在的矩形区域，选择区域的范围需要覆盖表格内容", "success", 10000);
         // 先在地图上绘制一个矩形,做为裁剪区域
        let snapObj = {}; // 设置的捕捉的实体
        getMapSnapPoints(map, snapObj);
        let res = await Draw.actionDrawRectangle(map, {
            api: {
                getSnapFeatures: snapObj //要捕捉的数据项在后面，通过属性features赋值
            },
            contextMenu: (e: any) => {
                // 给地图发送Enter键消息即可取消，模拟按Enter键
                map.fire("keyup", {keyCode:13})
            }
        }) as any;
        if (res.cancel) {
            return // 取消操作
        }
        // 获取所绘制的坐标
        let rectCoord = map.fromLngLat(res.features[0].geometry.coordinates[0]);
        // 取左下角和右下角两个点
        let  bounds: [number, number, number, number] = [rectCoord[0].x, rectCoord[0].y, rectCoord[2].x, rectCoord[2].y];
        strBounds = bounds.join(',');
    } 

    let res = await dialog({
        is: ExtractTable,
        props: {
            bounds: strBounds
        },
        showBtn: false,
    })
    if (res && res.cancel) return;
    let data = res.data;
    let bShowResult = data.debugInfo.indexOf("noresult") == -1 // 如果调试数据中没有不绘制结果这个选项，那输出结果
    let bDrawDebugLine = data.debugInfo.indexOf("lines") >= 0; // 输出调试线
    let bDrawDebugRect = data.debugInfo.indexOf("rects") >= 0; // 输出调试表格范围
    let bDrawDebugFlag = data.debugInfo.indexOf("flags") >= 0; // 输出调试位置标识
    let bDrawDebugCells = data.debugInfo.indexOf("cells") >= 0; // 输出单元格线位置标识 
    let bChildmapRect =  data.debugInfo.indexOf("childmapRect") >= 0; // 是否查找子图范围

    if (map.logInfo) map.logInfo("正在提取表格，请稍候...", 2000);

    let svc = map.getService();
    let result = await svc.execCommand("extractTable", {
        ...data,
        debug: bDrawDebugLine || bDrawDebugRect ||  bDrawDebugFlag || bDrawDebugCells,
        findChildMapRects: bChildmapRect,
        mapid: svc.currentMapParam()?.mapid,
        version:  svc.currentMapParam()?.version,
        layer: svc.currentMapParam()?.layer,
        // 如果直接内存打开的话，用表达式查询，如果几何渲染打开，用空间查询
        geom: svc.currentMapParam()?.mapopenway != vjmap.MapOpenWay.Memory
    }, "_null", "v1");

    if (result.error) {
        showError(result.error);
        return;
    }


    if (drawDebugSourceIdSet.size > 0) {
        for(let sId of drawDebugSourceIdSet) {
            // @ts-ignore
            map.removeSourceEx(sId);
        }
        drawDebugSourceIdSet.clear();
    }
    if (bShowResult && !bChildmapRect) {
        // 如果显示结果
        drawTables(map, result.tables);
    }
    if (bDrawDebugLine) {
        // 如果要输出调试数据中的线条
        drawLines(map, result.debug_table_lines)
    }
    if (bDrawDebugRect) {
         // 如果要输出调试表格范围
        drawRects(map, result.debug_table_bounds)
    }
    if (bDrawDebugFlag) {
        // 如果要输出调试位置标识
        drawFlags(map, result.debug_table_posflag)
    }
    if (bDrawDebugCells) {
        // 如果要输出单元格线
        drawCells(map, result.tables)
    }
    if (bChildmapRect) {
        // 显示查找的子图范围
        drawChildMapRects(map, result.childMapRects)
    }
}


// 绘制提取到的表格内容
const drawTables = (map: Map, tables: any[]) => {
    if (!tables) {
        ElMessage({
            type: 'warning',
            message: `没有找到任何表格!`,
        })
        return
    }
    ElMessage({
        type: 'success',
        message: `共找到 ${tables.length} 个表格，请在图上点击相应表格查看表格数据!`,
    })

    let geoDatas: any = {
        "type": "FeatureCollection",
        "features": []
    }
    let maxArea = 0;
    let tableMaxAreaIdx = 0;
    for(let t = 0; t < tables.length; t++) {
        let rect = vjmap.GeoBounds.fromString(tables[t].rect);
        // 计算面积用于第一次显示面积最大的表格
        let area = rect.width() * rect.height();
        if (area > maxArea) {
            tableMaxAreaIdx  = t;
            maxArea = area;
        }
        let pts = rect.toPointArray();
        pts.push(pts[0]); // 闭合
        geoDatas.features.push(
            {
                "id": t,
                "type": "Feature",
                "properties": {
                    color: vjmap.randomColor(),
                    index: t
                },
                "geometry": {
                    "coordinates": [pts],
                    "type": "Polygon"
                }
            })
    }

    let polygons = new vjmap.Polygon({
        data: map.toLngLat(geoDatas),
        // 如果是hover状态时，用红色，非hover状态时，取属性中的'color'做为颜色值
        fillColor: ['get', 'color'],
        fillOpacity: ['case', ['to-boolean', ['feature-state', 'hover']], 0.4, 0.3],
        fillOutlineColor: "#f00",
        isHoverPointer: true,
        isHoverFeatureState: true
    });
    polygons.addTo(map);
    drawDebugSourceIdSet.add(polygons.sourceId);

    let popupWindow: any;
    let prop: any;
    const showPopup = (index: number, position?: any) => {
        if (popupWindow) {
            map.removeControl(popupWindow);
        }
        prop = {
            index,
            data: tables[index],
            vueComp: TableInfoPopup,
            position: "top-left"
        }
        popupWindow = new VueCompControl(prop)
        // @ts-ignore
        prop.context = {
            map,
            control: popupWindow,
            polygons,
            geoDatas,
            position: position,
            showPopup
        }
        map.addControl(popupWindow);
    }
    polygons.clickLayer((e: any) => {
        showPopup(e.features[0].properties.index, map.fromLngLat(e.lngLat))
    })

    if (tables.length > 0) {
        // 自动显示第一个面积大的
        showPopup(tableMaxAreaIdx)
    }
}


const drawLines = (map: Map, data: any) => {
    let geoDatas = JSON.parse(data);
    geoDatas = geoDatas.map((d: any) => ({
        points: map.toLngLat(d),
        properties: {}
    }));
    let polylines = new vjmap.Polyline({
        data: geoDatas,
        lineColor: ['case', ['to-boolean', ['feature-state', 'hover']], 'red', '#FF7F27'],
        lineWidth: 5,
        isHoverPointer: true,
        isHoverFeatureState: true
    });
    polylines.addTo(map);
    drawDebugSourceIdSet.add(polylines.sourceId);
}

const drawRects = (map: Map, data: any) => {
    let geoDatas = JSON.parse(data);
    let polygons = new vjmap.Polygon({
        data: map.toLngLat(geoDatas),
        fillColor: '#A1FB8E',
        fillOpacity: ['case', ['to-boolean', ['feature-state', 'hover']], 0.6, 0.8],
        fillOutlineColor: "#f00",
        isHoverPointer: true,
        isHoverFeatureState: true
    });
    polygons.addTo(map);
    drawDebugSourceIdSet.add(polygons.sourceId);
}


const drawChildMapRects = (map: Map, data: any) => {
    if (data.length == 0) {
        ElMessage({
            type: 'warning',
            message: `没有找到任何子图范围!`,
        })
        return;
    }
    ElMessage({
        type: 'success',
        message: `共找到 ${data.length} 个子图!`,
    })
    let geoDatas: any = [];
    for(let n = 0; n < data.length; n++) {
        let bounds = vjmap.GeoBounds.fromArray(data[n].bounds);
        let pts = bounds.toPointArray();
        pts.push(pts[0]);
        geoDatas.push({
            points: map.toLngLat(pts),
            properties: {
                index: n
            }
        })
    }
    let polygons = new vjmap.Polygon({
        data: geoDatas,
        fillColor: '#A1FB8E',
        fillOpacity: ['case', ['to-boolean', ['feature-state', 'hover']], 0.6, 0.8],
        fillOutlineColor: "#ff0",
        isHoverPointer: true,
        isHoverFeatureState: true
    });
    polygons.addTo(map);
    drawDebugSourceIdSet.add(polygons.sourceId);
}


const drawFlags = async (map: Map, data: any) => {
    let geoDatas = JSON.parse(data);
    if (!map.hasImage("stretchTextBackImg")) {
        await map.loadImageEx("stretchTextBackImg", "./images/textback.png", {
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
    const symbols = new vjmap.Symbol({
        data: map.toLngLat(geoDatas),
        iconAnchor: "bottom",
        iconOffset: [-2, -10],
        textTranslate: [-2, -10],
        textAnchor: "bottom",
        iconImage: "stretchTextBackImg",
        textField: ['get', 'text'],
        textFont: ['Arial Unicode MS Regular'],
        textSize: 16,
        textColor: '#FFFFFF',
        iconTextFit: "both",
        iconAllowOverlap: true,
        textAllowOverlap: true
    });
    symbols.addTo(map);
    drawDebugSourceIdSet.add(symbols.sourceId);
}

const drawCells =  (map: Map, tables: any[]) => {
    let geoDatas: any = []
    for(let t = 0; t < tables.length; t++) {
        let rows = tables[t].rows.map( (r: string) => +r)
        let cols = tables[t].cols.map( (c: string) => +c)
        for(let n = 0; n < rows.length; n++) {
            let p1 = [cols[0], rows[n]];
            let p2 = [cols[cols.length - 1], rows[n]];
            geoDatas.push({
                points: map.toLngLat([p1, p2]),
                properties: {
                }
            })
        }

        for(let n = 0; n < cols.length; n++) {
            let p1 = [cols[n], rows[0]];
            let p2 = [cols[n], rows[rows.length - 1]];
            geoDatas.push({
                points: map.toLngLat([p1, p2]),
                properties: {
                }
            })
        }
    }
    
    let polylines = new vjmap.Polyline({
        data: geoDatas,
        lineColor: ['case', ['to-boolean', ['feature-state', 'hover']], 'red', '#FF7F27'],
        lineWidth: 5,
        isHoverPointer: true,
        isHoverFeatureState: true
    });
    polylines.addTo(map);
}