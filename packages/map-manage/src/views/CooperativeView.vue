<template>
    <el-page-header :title="t('cooperative.pageTitle')" :content="t('cooperative.pageContent')" @back="goBack" />

    <div class="cooperative-wrapper">
        <div class="leftbar">
            <el-input class="filter" v-model="filterText" placeholder="Filter keyword" />
            <el-scrollbar class="tree">
                <el-tree ref="treeRef" :props="props" :load="loadNode" lazy show-checkbox  
                    :filter-node-method="filterNode" 
                    @check="nodeCheckChange"
                />
            </el-scrollbar>

            <div class="btn">
                <el-button type="success" round size="large" @click="createCooperMap" :loading="isCreateing">{{ t('cooperative.createBtn') }}</el-button>
                <el-checkbox class="check" v-model="isSetZoomMin" :label="t('cooperative.autoZoom')" size="small" />
            </div>


            <el-table class="table" stripe :data="tableData" height="150">
                <el-table-column prop="mapid" :label="t('cooperative.colMapId')" width="100" />
                <el-table-column prop="layers" :label="t('cooperative.colLayers')" />
            </el-table>
        </div>
        <div id="mapcontainer"></div>
    </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useLocalePath } from '~/composables/useLocalePath'
import { useI18n } from 'vue-i18n'
import vjmap, { IWmsTileUrl, Map } from 'vjmap'
import 'vjmap/dist/vjmap.min.css'
import { useAppStore } from '~/store/app'
import { reactive, ref, onMounted, watch, UnwrapRef } from 'vue';
import { createNewMap, addWmsLayer, IAddMapLayer} from '~/lib/mapCompose';
import type { ElTree } from 'element-plus'
import { showError } from '~/utils/ui';
interface Tree {
  name: string
  leaf?: boolean
}
const app = useAppStore();
const router = useRouter();
const { localePath } = useLocalePath();
const { t } = useI18n();
const goBack = () => {
    router.push(localePath('/'))
}
let map: Map; // 地图对象
const treeRef = ref<InstanceType<typeof ElTree>>()
const isCreateing = ref(false);
const isSetZoomMin = ref(true);

const serviceUrl = app.serviceUrl;
const accessToken = app.accessToken;
let svc = new vjmap.Service(serviceUrl, accessToken);
// 切换至指定工作区
svc.switchWorkspace(app.curWorkspace);
if (app.accessKey) {
    app.accessKey.split(";").map((key: string)=> svc.addAccessKey(key));
}
onMounted(async () => {
    await app.getServerConfig();
    map = await createNewMap("mapcontainer", svc);
});

// 选择的图层数据
let selectedMapLayers: IAddMapLayer[] = [];

const filterText = ref('')
const props = {
  label: 'name',
  children: 'layers',
  isLeaf: 'leaf',
}

watch(filterText, (val) => {
  treeRef.value!.filter(val)
})

const filterNode = (value: string, data: any) => {
  if (!value) return true
  return data.name.includes(value) || data.leaf
}

let tableData: UnwrapRef<any> = ref([])

const getMapDatas = async () => {
    let infos = app.mapInfos;
    if (!infos || Object.keys(infos).length == 0) {
        // 没有获取过数据，再获取下
        await app.getMapInfos();
        infos = app.mapInfos;
    }
    let datas = [];
    for (let m in infos) {
        let item: any = {};
        item.mapId = m;
        // @ts-ignore
        let versions = infos[m].sort((a: any, b: any) => {
            let av = +a.version.substring(1); // 把版本前端的v去了，然后转为数字
            let bv = +b.version.substring(1);
            return bv - av;
        }); // 根据版本号排序，把最新的版本放前面
        let maxVersion = versions[0];
        item.version = maxVersion.version;
        item.name = m;
        datas.push(item);
    }
    return datas;
}

const loadNode = async (node: any, resolve: (data: Tree[]) => void) => {
  if (node.level === 0) {
    let mapDatas = await getMapDatas();
    return resolve(mapDatas)
  }
  if (node.level > 1) return resolve([])
  let data = node.data;
  // 获取元数据，得到图层列表
  let meta = await svc.metadata(data.mapId, data.version);
  let layers = meta.layers.map((e: any) => {
      return {
        ...e,
        mapId: data.mapId,
        version: data.version,
        leaf: true,
      }
  })
  resolve(layers)
}

const nodeCheckChange = async (data: any, node: any) => {
    // 遍历所有的选择节点，把不同的地图id找出来
    let mapIds = node.checkedNodes.reduce((acc: any, cur: any) => {
        acc.add(cur.mapId);
        return acc;
    }, new Set());
    selectedMapLayers = [];
    for(let mid of mapIds) {
        let layers = node.checkedNodes.filter((n: any) => n.mapId == mid && n.leaf)?.map((e: any) => e.name)
        selectedMapLayers.push({
            mapid: mid,
            version: "",// 不用输入版本号，表示以后都用最新版本的
            layers: layers.length != 0 ? layers : undefined // 有设置图层时，才需要传layers字段，否则不用传，表示用默认图层就可以
        })
    }
    // 设置表格数据
    tableData.value = selectedMapLayers.map(m => {
        return {
            mapid: m.mapid,
            layers: m.layers?.join(",")
        }
    })
    let boundsValid = await addWmsLayer(map, selectedMapLayers, isSetZoomMin.value);
    if (!boundsValid) {
        showError(t('cooperative.boundsTooBig'));
    }
}

const createCooperMap = async ()=> {
    if(selectedMapLayers.length == 0) {
        showError(t('cooperative.selectFirst'));
        return;
    }
    isCreateing.value = true;
    try {
        let res = await svc.composeNewMap(selectedMapLayers);
        isCreateing.value = false;
        // 导航至上传界面，把新生成的文件id做为参数传递上去。因为新文件在后台已生成，所以不要上传了，只要传fileid即可
        res.mapfrom = res.mapfrom ? encodeURIComponent(res.mapfrom) : '';
        res.mapdependencies = res.mapdependencies ? encodeURIComponent(res.mapdependencies) : '';
        res.subfrom = res.subfrom ? encodeURIComponent(res.subfrom) : '';
        res.subdependencies = res.subdependencies ? encodeURIComponent(res.subdependencies) : '';
        router.push(localePath(`/upload?fileid=${res.fileid}&mapfrom=${res.mapfrom}&mapdependencies=${res.mapdependencies}&subfrom=${res.subfrom}&subdependencies=${res.subdependencies}`));
    } catch (error) {
        showError(t('cooperative.createError'), error);
        isCreateing.value = false;
    }
}
</script>

<style scoped lang="scss">
.cooperative-wrapper {
    display: flex;
    flex-direction: row;
    margin: 0px;
    padding: 0px;
    width: 100%;
    height: calc(100% - 24px);
    background-color: rgb(227, 246, 249);
}

:deep .el-upload-dragger {
    border: 1px dashed #d1f8e1 !important;
}

.leftbar {
    width: 500px;
    height: 100%;
    margin: 0px;
    padding: 0px;
}

#mapcontainer {
    width: 100%;
    height: 100%;
    background-color: #022B4F;
    position: relative;
    display: block;
}

.tree {
    margin: 0px;
    padding: 0px;
    height: calc(100% - 226px);
}

.btn {
    padding: 0px;
    height: 50x;
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: center;

    .check {
        margin-left: 15px;
    }
}

.table {
    margin: 0px;
    padding: 0px;
    height: 150x;
}

.filter {
    margin: 0px;
    padding: 0px;
    height: 32x;
}
</style>