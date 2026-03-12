
const geoJsonLayer = (editor: any) => {
    let code: string = 
`let geoDatas = [];


// 先增加一个空GeoJSON数据源和图层至地图中，以后只要修改数据源就可以了
const addGeojsonSourceLayerToMap = () => {
	let sourceId = "geojson_source_" + vjmap.RandomID()
	map.addGeoJSONSource(sourceId, {
		type: "FeatureCollection",
		features: []
	});

	// 填充图层
	map.addFillLayer(sourceId + "-layer-polygons", sourceId, {
		source: sourceId,
		// 颜色分为两个状态，一个是选择高亮的颜色，一个是默认颜色
		fillColor: ['case', ['to-boolean', ['feature-state', 'selected']], '#57FFC9', ['get', 'color']],
		fillAntialias: true,
		fillOutlineColor: ['get', 'color'],
		fillOpacity: ["get", "alpha"],
		filter: ['!=', ['get', 'isline'], true]
	})

	// 填充边框图层
	map.addLineLayer(sourceId + "-layer-polygons-border", sourceId, {
		source: sourceId,
		lineOpacity: ["get", "alpha"],
		// 颜色分为两个状态，一个是选择高亮的颜色，一个是默认颜色
		lineColor:  ['case', ['to-boolean', ['feature-state', 'selected']], '#57FFC9', ['get', 'color']],
		filter: ['!=', ['get', 'isline'], true]
	})

	// 线图层
	map.addLineLayer(sourceId + "-layer-lines", sourceId, {
		source: sourceId,
		lineCap: "round",
		lineWidth: ['get', 'lineWidth'],
		lineOpacity: ["get", "alpha"],
		// 颜色分为两个状态，一个是选择高亮的颜色，一个是默认颜色
		lineColor: ['case', ['to-boolean', ['feature-state', 'selected']], '#57FFC9', ['get', 'color']],
		filter: ['==', ['get', 'isline'], true]
	})

	// 点符号图层
	map.addCircleLayer(sourceId + "-layer-points", sourceId, {
		source: sourceId,
        circleRadius: 6,
		circleOpacity: ["get", "alpha"],
		// 颜色分为两个状态，一个是选择高亮的颜色，一个是默认颜色
		circleColor: ['case', ['to-boolean', ['feature-state', 'selected']], '#57FFC9', ['get', 'color']],
        filter: ['==', ['get', 'ispoint'], true]
	})

	let layerIds = map.layersBySource(sourceId);

	// 清空高亮选择的实体
	const clearSelected = ()=> {
		map.removeFeatureState({
			source: sourceId
		})
		// 触发一个取消点击的事件
		map.fire(sourceId + "_click", {
			id: ""
		})
	}

	// 对每个图层增加一个点击事件，点击的时候，能选择整个符号
	const selectLayer = e => {
		if (map.isInteracting()) return; // 如果地图正在交互操作，不执行
		// 先把之前选择的清空
		clearSelected();
		if (!e || !e.features || e.features.length === 0) return;
		let selFeature = e.features[0];

        let id = selFeature.id;
        map.setFeatureState({
            source: selFeature.source,
            id: id
        }, {
            selected: true
        })
		// 触发一个取消点击的事件, 把符号id传上
		map.fire(sourceId + "_click", {
			id: id,
			selFeature: id,
			event: e
		})
	}
	for(let layerId of layerIds) {
		// 给每个图层加个点击事件，点击上面的元素时高亮显示
		map.on("click", layerId, selectLayer)
	}
	const unSelectLayer = event => {
		if (map.isInteracting()) return; // 如果地图正在交互操作，不执行
		// 如果点击上面图层之外的地方，需要把之前选择高亮的实体清空
		if (map.queryRenderedFeatures(event.point).filter(feature => feature.source === sourceId).length === 0) {
			// 把之前选择的清空
			clearSelected();
		}
	}
	// 响应地图的事件
	map.on("click", unSelectLayer);
	// 修改数据源
	const setData = (newData, isAppend = true) => {
		// 得到原来的数据源
		let data = getData();
		if (isAppend) {
			data.features = [...data.features, ...newData.features]
		} else {
			data.features = [...newData.features]
		}
		map.setData(sourceId, data);
	}

	const getData = () => {
		return map.getSourceData(sourceId)
	}
	// 全部清空
	const clear = ()=> {
		for(let layerId of layerIds) {
			map.off("click", layerId, selectLayer)
		}
		map.on("off", unSelectLayer);
		map.removeSourceEx(sourceId)
	}
	return {
		sourceId,
		setData,
		getData,
		clear
	}
}
let { sourceId, setData, getData, clear} = addGeojsonSourceLayerToMap();

// 设置数据
// 因为这只是坐标数据，没有颜色等属性，这里模拟一些属性，实际中根据需要自己设置不同的属性用于绘制
let features = featureCollection.features;
for (let i = 0; i < features.length; i++) {
    
    let geometry = features[i].geometry;
    features[i].properties = features[i].properties || {}
    if (geometry.type == 'LineString') {
        features[i].properties.isline = true;
    } else if (geometry.type == 'Point') {
        features[i].properties.ispoint = true;
    }
    features[i].properties = {
        color: vjmap.randomColor(),
        alpha: 1.0,
        lineWidth: 1,
        id: features[i].id,
        ...features[i].properties
    }
    features[i].id = i + 1; // id只能为数字
}
setData(map.toLngLat(featureCollection), false);

// 最后返回用于取消清空的函数
return {
    param: clear,
    remove: (clear) => {
        clear()
    }
}
`;
    editor.setValue(code)
}



export const featuresButtons = [
    { nameKey: 'dataDisplayDlg.geojsonLayer', click: geoJsonLayer }
]
