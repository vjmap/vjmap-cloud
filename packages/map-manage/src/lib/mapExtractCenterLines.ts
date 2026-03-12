import vjmap, { Map } from 'vjmap'
import { ElMessage } from 'element-plus';


// 绘制提取到的中心线
export const drawCenterLines = (map: Map, resultData: any) => {
    let defaultOptions = vjmap.Draw.defaultOptions()
   // 设置选中时只显示2个像素的宽度
    defaultOptions.styles[7]['paint']['line-width'] = 2
    let draw = map.getDrawLayer(defaultOptions);
    if (!resultData && resultData.status !== true) {
        ElMessage({
            type: 'warning',
            message: resultData.error || `没有找到任何中心线!`,
        })
        return () => draw.deleteAll();
    }
    let centerlines = resultData.centerlines || []
    if (centerlines.length > 0) {
        ElMessage({
            type: 'success',
            message: `提取中心线成功! 共提取到${centerlines.length}条中心线`,
        })
        let geoDatas: any = {
            "type": "FeatureCollection",
            "features": []
        }
        
        for(let t = 0; t < centerlines.length; t++) {
            geoDatas.features.push(
             {
                    "id": t,
                    "type": "Feature",
                    "properties": {
                        color: "#00ffff",
                        "line_width": 8,
                        index: t,
                        "dataType": "centerlines"
                    },
                    "geometry": {
                        "coordinates": centerlines[t],
                        "type": "LineString"
                    }
          })
        }
        draw.add(map.toLngLat(geoDatas))
    }
    
    let extractLines = resultData.extractLines || []
    let extractLines_polylines: any;
    if (extractLines.length > 0) {
        let geoDatas: any = {
            "type": "FeatureCollection",
            "features": []
        }
        
        for(let t = 0; t < extractLines.length; t++) {
            geoDatas.features.push(
             {
                    "id": t,
                    "type": "Feature",
                    "properties": {
                        color: vjmap.randomColor(),
                        "line_width": 2,
                        index: t,
                        "dataType": "extractLines"
                    },
                    "geometry": {
                        "coordinates": extractLines[t],
                        "type": "LineString"
                    }
          })
        }
        extractLines_polylines = new vjmap.Polyline({
            data: map.toLngLat(geoDatas),
            // 如果是hover状态时，用红色，非hover状态时，取属性中的'color'做为颜色值
            lineColor: ['case', ['to-boolean', ['feature-state', 'hover']], 'red', ['get', 'color']],
            lineWidth: 2,
            isHoverPointer: true,
            isHoverFeatureState: true
        });
        extractLines_polylines.addTo(map);
        extractLines_polylines.hoverPopup((f: any) => `<h3>ID: ${f.id}</h3>objectids: ${f.properties.objectids}`, { anchor: 'bottom' });
    }
    
    let centerlines_geojson_polylines: any;
    if (resultData.centerlines_geojson) {
        let centerlines_geojson = resultData.centerlines_geojson
        try {
            centerlines_geojson = JSON.parse(centerlines_geojson)
            centerlines_geojson.features.forEach((feature: any) => {
               feature.properties.color = vjmap.randomColor()
               feature.properties.line_width = 2
               feature.properties.dataType = "centerlines_geojson"
            })
            
            centerlines_geojson_polylines = new vjmap.Polyline({
                data: map.toLngLat(centerlines_geojson),
                // 如果是hover状态时，用红色，非hover状态时，取属性中的'color'做为颜色值
                lineColor: ['case', ['to-boolean', ['feature-state', 'hover']], 'red', ['get', 'color']],
                lineWidth: 4,
                isHoverPointer: true,
                isHoverFeatureState: true
            });
            centerlines_geojson_polylines.addTo(map);
            centerlines_geojson_polylines.hoverPopup((f: any) => `<h3>ID: ${f.id}</h3>objectids: ${f.properties.objectids}`, { anchor: 'bottom' });
        }
        // @ts-ignore
        catch(e) {
            
        }
    }
   
    

   
    let paralleLineJson_polylines: any;
    if (resultData.paralleLineJson) {
        let paralleLineJson = resultData.paralleLineJson
        try {
            paralleLineJson = JSON.parse(paralleLineJson)
            paralleLineJson.features.forEach((feature: any) => {
               feature.properties.color = vjmap.randomColor()
               feature.properties.line_width = 2
               feature.properties.dataType = "paralleLineJson"
            })
            
            paralleLineJson_polylines = new vjmap.Polyline({
                data: map.toLngLat(paralleLineJson),
                // 如果是hover状态时，用红色，非hover状态时，取属性中的'color'做为颜色值
                lineColor: ['case', ['to-boolean', ['feature-state', 'hover']], 'red', ['get', 'color']],
                lineWidth: 4,
                isHoverPointer: true,
                isHoverFeatureState: true
            });
            paralleLineJson_polylines.addTo(map);
            paralleLineJson_polylines.hoverPopup((f: any) => `<h3>ID: ${f.id}</h3>objectids: ${f.properties.objectids}`, { anchor: 'bottom' });
        }
        // @ts-ignore
        catch(e) {
            
        }
    }

    return () => {
        if (centerlines_geojson_polylines) centerlines_geojson_polylines.remove();
        if (extractLines_polylines) extractLines_polylines.remove();
        if (paralleLineJson_polylines) paralleLineJson_polylines.remove();
        draw.deleteAll();
    }
}