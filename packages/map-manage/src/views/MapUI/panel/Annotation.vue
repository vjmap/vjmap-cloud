<template>
    <div class="listPanel">
        <div class="header">
             <el-button type="success" size="small"  :icon="DocumentAdd" @click="addAnnotataion">{{ t('panel.addAnnotation') }}</el-button>
        </div>
        <el-scrollbar class="content">
            <el-space direction="vertical">
				<el-empty :description="t('panel.emptyAnnotation')" v-if="getMapAnnotataions.length == 0"></el-empty>
				<el-card v-for="item in getMapAnnotataions" :key="item.id" class="box-card">
				<template #header>
					<div class="card-header">
						<div :title="item.name">{{item.name}}</div>
						<el-button-group class="ml-4">
							<el-tooltip
								effect="dark"
								:content="t('panel.exportAnnotationTip')"
								placement="top"
							>
								<el-button class="button" size="small" :icon="Position" @click="()=>exportItem(item)"></el-button>
							</el-tooltip>
							<el-tooltip
								effect="dark"
								:content="t('panel.editAnnotationTip')"
								placement="top"
							>
								<el-button class="button" size="small" :icon="Edit" @click="()=>editItem(item)"></el-button>
							</el-tooltip>
							<el-tooltip
								effect="dark"
								:content="t('panel.showHideAnnotationTip')"
								placement="top"
							>
								<el-button class="button" size="small" :icon="Switch" @click="()=>switchItem(item)"></el-button>
							</el-tooltip>
							<el-tooltip
								effect="dark"
								:content="t('panel.deleteAnnotationTip')"
								placement="top"
							>
								<el-button class="button" size="small" :icon="Remove" @click="()=>removeItem(item)"></el-button>
							</el-tooltip>
						</el-button-group>
					</div>
				</template>
				<el-image
					:class="[item.darkTheme ? 'drakBackground' : '', 'img']"
					lazy
					:src="item.imgSrc"
					fit="fill"
					@click="()=>gotoView(item)"
				></el-image>
				</el-card>
			</el-space>
        </el-scrollbar>
    </div>
</template>

<script setup lang="ts">
import { computed, inject, nextTick } from 'vue';
import { useI18n } from 'vue-i18n';
import vjmap, { Map, DivOverlay } from 'vjmap'
import { DocumentAdd, Remove, Edit, Switch, Position } from '@element-plus/icons-vue'
import { useAppStore, AnnotataionInfo } from '~/store/app'
import { emitter, getInput, showConfirm, showError } from '~/utils/ui';
import { createDivSvg } from '~/utils/map';

const { t } = useI18n();
const app = useAppStore();

const map = (inject('map') as Function)() as Map;
let svc = map.getService();

const getMapAnnotataions = computed(() => {
	let key = `${app.curMapId}_${app.curVersion}`;
	let Annotataions = app.myAnnotataions as any;
	if (!Annotataions || !(key in Annotataions)) return [];
	return [...Annotataions[key] as AnnotataionInfo[]].reverse()
})

const addAnnotataion = async () => {
    emitter.emit('changeUiAction', 'annotataion');
}

const removeItem = async (item: AnnotataionInfo) => {
	try {
		await showConfirm(t('panel.confirmDeleteAnnotation', { name: item.name }));
		app.removeAnnotataion(
			app.curMapId,
			app.curVersion,
			item.id
		)
		let annoIdDivOverlay = app.annoIdDivOverlay as any;
		let divOverlay = annoIdDivOverlay[item.id] as DivOverlay;
		if (divOverlay) {
			divOverlay.remove();
			delete annoIdDivOverlay[item.id];
		}
	} catch (error) {
		
	}
}

const editItem = async (item: AnnotataionInfo) => {
	map.setCenter([item.centerX, item.centerY]);
	map.setZoom(item.zoom);
	map.setBearing(item.bearing);
	map.setPitch(item.pitch);
	emitter.emit('changeUiAction', 'annotataion');
	await nextTick();
	emitter.emit('loadAnnotataion', item);
}

const switchItem = (item: AnnotataionInfo) => {
	let div = document.getElementById(item.id);
	if (div) {
		div.style.display = (div.style.display == "none") ? "" : "none";
	}
}

const gotoView = (item: AnnotataionInfo) => {
	let div = document.getElementById(item.id);
	if (!div) {
		// 没有
		let divOverlay = createDivSvg(map, item.id, item.pt1, item.pt2, item.width, item.height, item.svg);
		(app.annoIdDivOverlay as any)[item.id] = divOverlay;
	}
	map.flyTo({
		center: [item.centerX, item.centerY],
		zoom: item.zoom,
		pitch: item.pitch,
		bearing: item.bearing,
	});
}


const exportItem = async (item: AnnotataionInfo) => {
	// 导出成dwg
	 // 导出成dwg
	let param = svc.currentMapParam();
	let svg = item.svg;
	let leftTopPoint = [item.pt1.x, item.pt1.y];
	let rightBottomPoint = [item.pt2.x, item.pt2.y];
	let layerName = "批注"
	let result = await svc.execCommand("imageSvgToDwg", {
        svg: svg,
        flipY: false,
        layer: layerName,
        hasMapBounds: true,
        mapBoundLeftTopX: leftTopPoint[0],
        mapBoundLeftTopY: leftTopPoint[1],
        mapBoundRightBtmX: rightBottomPoint[0],
        mapBoundRightBtmY: rightBottomPoint[1],
        retDocument: true
    }, "_null", "v1");
    if (result.error) {
       showError(result.error);
        return
    }
    let doc = JSON.parse(result.doc);
    doc.from = `${param.mapid}/${param.version}`;

	// js代码
	let res = await svc.updateMap({
		// 获取一个临时的图id(临时图形只会用临时查看，过期会自动删除)
		mapid: vjmap.getTempMapId(1), // 临时图形不浏览情况下过期自动删除时间，单位分钟。默认30
		filedoc: JSON.stringify(doc),
		mapopenway: vjmap.MapOpenWay.Memory,
		style: {
			backcolor: 0 // 如果div背景色是浅色，则设置为oxFFFFFF
		}
	})
	if (res.error) {
		showError(res.error);
		return;
	}
	let href = window.location.origin + window.location.pathname;
	let url = href + `#/map/${res.mapid}?mapopenway=Memory&version=${res.version}`;

	window.open(url);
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
        justify-content: end;
        border-bottom: 1px solid #989898;
        align-items: center;
		padding: 5px;
    }

	.card-header {
		display: flex;
        flex-direction: row;
        justify-content: space-between;
        align-items: center;
		padding: 5px;
	}

    .content {
        flex: 1;
    }
  
	:deep(.el-space) {
		display: block;
	}
	:deep(.el-card__body) {
		padding: 0px;
	}

	:deep(.el-card__header) {
		padding: 2px 2px;
	}

	.img {
		width: 100%;
		height: 200px;
		cursor: pointer;
	}
}
.drakBackground {
	background-color: #022B4F;
}

</style>

