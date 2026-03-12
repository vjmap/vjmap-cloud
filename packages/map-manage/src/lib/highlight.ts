
import vjmap, { Map, IConditionQueryFeatures, GeoPoint } from 'vjmap';

export const addHighLightSourceLayer = (map: Map, layerId?: string, highlightColor?: string) => {
    let name = layerId ?? "myhighlight";
    highlightColor = highlightColor ?? "#FF8957";
    //  数据源
    map.addGeoJSONSource(`${name}-source`, {
        type: "FeatureCollection",
        features: []
    });

    map.addLineLayer(`${name}-line-layer`, `${name}-source`, {
        lineJoin: "round",
        lineCap: "round",
        lineColor: highlightColor,
        lineWidth: 3,
        lineOpacity: 0.8,
        filter: [
            "==",
            ["geometry-type"],
            "LineString"
        ]
    });


    map.addFillLayer(`${name}-fill-layer`, `${name}-source`, {
        fillColor: highlightColor,
        fillOpacity: 1.0,
        filter: [
            "==",
            ["geometry-type"],
            "Polygon"
        ]
    })

}
export const clearHighLightSourceLayer = (map: Map, layerId?: string) => {
    let name = layerId ?? "myhighlight";
    if (map.getSource(`${name}-source`)) {
        // @ts-ignore
        map.getSource(`${name}-source`).setData({
            type: "FeatureCollection",
            features: []
        });
    }
};


export const getHighlightEntities = async (
        map: Map, 
        bounds: [number, number, number, number] |  [number, number][], 
        useGeomCoord?: boolean,
        queryParam?: IConditionQueryFeatures,
        isClearOld?: boolean,
        layerId?: string,
        highlightColor?: string
    ) => {
    let name = layerId ?? "myhighlight";
    let svc = map.getService();
    let isPolygonSel = bounds.length > 0 && Array.isArray(bounds[0])
    // @ts-ignore
    let isPointSel = !isPolygonSel && vjmap.geoPoint([bounds[0], bounds[1]]).equals(vjmap.geoPoint([bounds[2], bounds[3]]))
    let res;
    if (isPointSel) {
        res = await svc.pointQueryFeature({
            zoom: map.getZoom(),
            // @ts-ignore
            x: bounds[0],
            // @ts-ignore
            y: bounds[1],
            ...queryParam
        });
    } else {
        res = await svc.conditionQueryFeature({
            condition: ``, // 只需要写sql语句where后面的条件内容,字段内容请参考文档"服务端条件查询和表达式查询"
            bounds:bounds,//查找此范围内的实体
            fields: "",
            includegeom: true, // 是否返回几何数据,为了性能问题，realgeom为false时，如果返回条数大于1.只会返回每个实体的外包矩形，如果条数为1的话，会返回此实体的真实geojson；realgeom为true时每条都会返回实体的geojson
            realgeom: true,
            isContains: isPolygonSel ? (bounds[0][0] < bounds[1][0]) :(bounds[0] > bounds[2]),//矩形包含才行,false是相交关系
            limit: 1000, //设置很大，相当于把所有的圆都查出来。不传的话，默认只能取100条
            ...queryParam
        })
    }

    const drawGeom = {
        geometries: [],
        properties: [],
        type: "GeometryCollection"
    }

    const drawCoord: any = {
        geometries: [],
        properties: [],
        type: "GeometryCollection"
    }

    if (res && res.result && res.result.length > 0) {
        if (!map.getSource(`${name}-source`)) {
            addHighLightSourceLayer(map, layerId, highlightColor);// 第一次初始化
        }

        for(let ent of res.result) {
            if (ent.geom && ent.geom.geometries) {
                for(let k = 0; k < ent.geom.geometries.length; k++) {
                    let g = ent.geom.geometries[k];
                    // @ts-ignore
                    drawGeom.geometries.push(g)
                    let p = { ... ent};
                    p.id = ent.id + "_" + k;
                    // @ts-ignore
                    drawGeom.properties.push(p)
                }
            } 
            if (!useGeomCoord) {
                // 使用位置坐标
                let coord = ent.points || ent.positon || ent.location || ent.origin || ent.center;
                if (coord) {
                    // 复杂的图形如复杂填充由多多边形组成，中间由;;进行隔开
                    let rings = coord.split(";;");
                    for(let r of rings) {
                        if (!r) continue;
                        let pts = r.split(";");
                        const points = pts.map((p: string) => map.toLngLat(vjmap.GeoPoint.fromString(p)));
                        
                        if (points.length == 1) {
                            drawCoord.geometries.push( {
                                // @ts-ignore
                                type: "Point",
                                // @ts-ignore
                                coordinates: points[0]
                            })
                            // @ts-ignore
                            drawCoord.properties.push(ent)
                        } else if (points.length > 1) {
                            drawCoord.geometries.push( {
                                // @ts-ignore
                                type: "LineString",
                                // @ts-ignore
                                coordinates: points
                            })
                            // @ts-ignore
                            drawCoord.properties.push(ent)
                        }
                    }
                }
            }
        }
        if (drawGeom.geometries.length > 0) {
            // @ts-ignore
            if (!isClearOld && map.getSource(`${name}-source`)?._data?.geometries) {
                // @ts-ignore
                map.getSource(`${name}-source`).setData({
                    geometries: [
                        // @ts-ignore
                        ...map.getSource(`${name}-source`)?._data?.geometries,
                        // @ts-ignore
                        ...drawGeom.geometries
                    ],
                    type: "GeometryCollection"
                });
            } else {
                // @ts-ignore
                map.getSource(`${name}-source`).setData({
                    geometries: drawGeom.geometries,
                    type: "GeometryCollection"
                });
            }
        } else {
            if (isClearOld) clearHighLightSourceLayer(map, name);
        }
    } else {
        if (isClearOld)  clearHighLightSourceLayer(map, name);
    }
    map.triggerRepaint();
    return useGeomCoord ? drawGeom : drawCoord;
};


export const clearHighlight  = (map: Map, layerId?: string) => {
    let name = layerId ?? "myhighlight";
    clearHighLightSourceLayer(map, name);
    map.triggerRepaint();
}