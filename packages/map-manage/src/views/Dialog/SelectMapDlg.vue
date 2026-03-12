<template>
    <el-space direction="vertical" class="container">
        <div>
            <el-space style="margin-bottom: 10px">
                <el-pagination v-model:current-page="page" v-model:page-size="pageSize" :page-sizes="[6, 12, 30, 60]"
                    :total="mapCards.length" layout="sizes, prev, pager, next" />
                <el-input v-model="seachKey" :placeholder="t('selectMapDlg.placeholder')" style="width: 200px">
                    <template #append>
                        <el-button type="primary" plain>{{ t('selectMapDlg.search') }}</el-button>
                    </template>
                </el-input>
                <el-button v-if="refMapId" type="primary" plain @click="sortBySimilarity">{{ t('selectMapDlg.sortBySimilarity') }}</el-button>
            </el-space>

            <el-scrollbar height="450px">
                <el-space wrap>
                    <el-card v-for="item in curPageMapCards" :key="item.mapId" style="width: 260px; height: 220px">
                        <el-image class="img" :src="item.curImgUrl" :fallback="emptyImage" :preview="false"
                            style="width: 180px; height: 180px" />
                        <div class="cardbar">
                            <el-dropdown @command="(ver: any) => item.setVersion(ver)">
                                <el-button size="small" class="version">
                                    {{ item.curVersion }}
                                </el-button>
                                <template #dropdown>
                                    <el-dropdown-menu>
                                        <el-dropdown-item v-for="ver in item.versions" :key="ver.version"
                                            :command="ver.version">
                                            {{ ver.version }}
                                        </el-dropdown-item>
                                    </el-dropdown-menu>
                                </template>
                            </el-dropdown>
                            <el-radio-group v-model="item.curMapOpenway" size="small">
                                <el-radio-button value="内存">{{ t('mapCard.openWayMemory') }}</el-radio-button>
                                <el-radio-button value="栅格">{{ t('mapCard.openWayRaster') }}</el-radio-button>
                                <el-radio-button value="矢量">{{ t('mapCard.openWayVector') }}</el-radio-button>
                            </el-radio-group>
                        </div>

                        <div class="cardName">
                            <div>
                                <el-tooltip :content="item.mapId" placement="top" :show-after="200">
                                    <div class="ellipsis" style="max-width: 200px">
                                        {{ t('selectMapDlg.mapName') }}: {{ item.mapId }}
                                    </div>
                                </el-tooltip>
                            </div>
                            <div>
                                <el-tooltip :content="item.curUploadname" placement="top" :show-after="200">
                                    <div class="ellipsis" style="max-width: 200px">
                                        {{ t('selectMapDlg.fileName') }}: {{ item.curUploadname }}
                                    </div>
                                </el-tooltip>
                            </div>
                            <div class="selectButton">
                                <el-button type="primary" plain color="#ff69b4" @click="() => selectMapItem(item)">
                                    {{ t('selectMapDlg.selected') }}
                                </el-button>
                            </div>
                            <div v-if="item.passwordProtection" class="imglock">
                                <el-icon class="lockIcon">
                                    <Lock style="width: 80px; height: 80px;" />
                                </el-icon>
                            </div>
                        </div>
                    </el-card>
                </el-space>
            </el-scrollbar>
        </div>
    </el-space>
</template>

<script setup lang="ts">
import { Lock } from '@element-plus/icons-vue'
import vjmap from 'vjmap';
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAppStore } from '~/store/app';
import { showError } from '~/utils/ui';
import { ElMessage } from 'element-plus'

const { t } = useI18n();
const app = useAppStore();
const emit = defineEmits(['confirm', 'cancel']);
const page = ref(1);
const pageSize = ref(12);
const mapCards = ref<any>([]);
const mapInfos = reactive<any>({});
const seachKey = ref("");
const emptyImage = ref('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAQAAAAEACAYAAABccqhmAAAACXBIWXMAAA7EAAAOxAGVKw4bAAADHUlEQVR4nO3UMQEAIAzAMMC/5yFjRxMFvXpn5gBNbzsA2GMAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEGYAEPYB58oE/VhFU1IAAAAASUVORK5CYII=');

const prop = defineProps({
    dialogify: {
        type: Object,
        required: false
    },
    showFooterButton: {
        type: Boolean,
        default: false,
        required: false
    },
    refMapId: {
        type: String,
        default: '',
        required: false
    },
    refMapVersion: {
        type: String,
        default: '',
        required: false
    }
})


interface PropOptions {
    sortType?: String
    sortOrder?: String
    searchKey?: String
}
const listMap = (opts?: PropOptions) => {
    let svc = new vjmap.Service(app.serviceUrl, app.accessToken);
    if (app.curWorkspace) {
        svc.switchWorkspace(app.curWorkspace);
    }
    if (app.accessKey) {
        app.accessKey.split(";").map((key: string) => svc.addAccessKey(key));
    }
    let cards = [];
    let infos = mapInfos.value;
    for (let m in infos) {
        let item: any = {};
        item.mapId = m;
        // 搜索
        if (opts?.searchKey) {
            if (item.mapId.indexOf(opts.searchKey) < 0) {
                let uploadnames = infos[m].map((item: any) => item.uploadname);
                // @ts-ignore
                if (!uploadnames.some((uploadname: string) => uploadname.includes(opts.searchKey))) {
                    let filenames = infos[m].map((item: any) => item.filename);
                    // @ts-ignore
                    if (!filenames.some((filename: string) => filename.includes(opts.searchKey))) {
                        continue;
                    }
                }
            }
        }
        item.versions = infos[m].sort((a: any, b: any) => {
            let av = +a.version.substring(1); // 把版本前端的v去了，然后转为数字
            let bv = +b.version.substring(1);
            return bv - av;
        }); // 根据版本号排序，把最新的版本放前面
        let maxVersion = item.versions[0];

        item.setVersion = function (ver: string) {
            let findVer = this.versions.find((v: any) => v.version == ver);
            this.curVersion = findVer.version; // 版本号
            this.curGeom = findVer.geom; // 几何渲染打开
            this.curStatus = findVer.status; // 状态 working(正在处理),  finish(处理完成), error(处理错误)
            this.curImgUrl = svc.thumbnailUrl(this.mapId, this.curVersion == "_" ? maxVersion.version : this.curVersion, 200, 200) + "&darkTheme=true"; // 图片地址
            this.curUploadname = findVer.uploadname; // 上传文件名
            this.curMtime = findVer.mtime; // 最近修改时间
            this.curErrMsg = findVer.errmsg // 如有错误，错误内容
            this.key = item.mapId + "_" + item.curVersion;
            this.mapdependencies = findVer.mapdependencies;//地图依赖
            this.passwordProtection = findVer.passwordProtection === true ? true : false; // 是否有密码保护

            this.curMapOpenway = this.curGeom ? '栅格' : '内存'; //  打开方式
        }
        item.setVersion(maxVersion.version); // 把最新的版本做为当前版本

        // 如果是协同图形，还需要加一个自动更新的最新版本，这样打开的时候，如果依赖的有变化，就会自动更新至最新版本
        if (item.mapdependencies) {
            let updateMaxVer = { ...maxVersion, version: "_" };// 版本号改了就可以，改成_，表示用自动更新至最新版本，其他数据和当前最新版本的数据一样
            item.versions = [updateMaxVer, ...item.versions]; //放到最前面
            item.setVersion(updateMaxVer.version); // 把自动更新的最新版本做为当前版本
        }

        // 打开地图的地址
        item.url = function () {
            let mapopenway = vjmap.MapOpenWay.GeomRender;
            let isVector = false;
            if (this.curMapOpenway == '内存') {
                mapopenway = vjmap.MapOpenWay.Memory;
            } else if (this.curMapOpenway == '矢量') {
                isVector = true;
            }
            let workspace = "";
            if (svc.getCurWorkspaceName()) {
                workspace = `&workspace=${svc.getCurWorkspaceName()}`
            }
            return `/map/${this.mapId}?version=${this.curVersion}&mapopenway=${mapopenway}&vector=${isVector}${workspace}`
        }

        cards.push(item);
    }

    // 排序
    if (opts?.sortType == "更新时间") {
        cards.sort((a, b) => {
            if (a.curMtime < b.curMtime) {
                return 1;
            }
            if (a.curMtime > b.curMtime) {
                return -1;
            }
            return 0;
        });
    } else if (opts?.sortType == "文件名称") {
        cards.sort((a, b) => {
            if (a.mapId < b.mapId) {
                return -1;
            }
            if (a.mapId > b.mapId) {
                return 1;
            }
            return 0;
        });
    }
    if (opts?.sortOrder == "倒序") {
        mapCards.value = cards.reverse();
    } else {
        mapCards.value = cards;
    }
}

const getMapInfos = async () => {
    try {
        let svc = new vjmap.Service(app.serviceUrl, app.accessToken);
        if (app.curWorkspace) {
            svc.switchWorkspace(app.curWorkspace);
        }
        if (app.accessKey) {
            app.accessKey.split(";").map((key: string) => svc.addAccessKey(key));
        }
        if (svc.serverUrl) {
            mapInfos.value = await svc.listMaps("", "*");
        }
    } catch (error) {
        console.error(error)
    }
}


const curPageMapCards = computed(() => {
    let offset = (page.value - 1) * pageSize.value;
    return (offset + pageSize.value >= mapCards.value.length) ? mapCards.value.slice(offset, mapCards.value.length) : mapCards.value.slice(offset, offset + pageSize.value);
});

onMounted(async () => {
    await getMapInfos();
    listMap({
        sortType: '更新时间'
    });
});

watch(seachKey, () => {
    listMap({
        sortType: '更新时间',
        searchKey: seachKey.value
    });
})


const selectMapItem = (item: any) => {
    emit("confirm", {
        mapid: item.mapId,
        version: item.curVersion,
        mapopenway: item.curMapOpenway == "内存" ? 'Memory' : 'GeomRender',
        isVectorStyle: item.curMapOpenway == "矢量"
    });
}

const sortBySimilarity = async () => {
    let svc = new vjmap.Service(app.serviceUrl, app.accessToken);

    // 地图相似度排序
    let result = await svc.execCommand("imageSimilarity", {
        mapid: prop.refMapId,
        version: prop.refMapVersion
    }, "_null", "v1");

    if (result.error) {
        showError(result.error);
        return;
    }
    if (result.ids && Array.isArray(result.ids)) {
        result.ids = result.ids.filter((id: string) => mapCards.value.some((card: any) => card.mapId === id));
        mapCards.value.sort((a: any, b: any) => {
            const indexA = result.ids.indexOf(a.mapId);
            const indexB = result.ids.indexOf(b.mapId);
            if (indexA === -1) return 1; // a is not in result.ids, place it at the end
            if (indexB === -1) return -1; // b is not in result.ids, place it at the end
            return indexA - indexB; // both are in result.ids, sort by their indices
        });
    }

    ElMessage({
        type: 'success',
        message: t('selectMapDlg.opSuccess'),
    })

}
</script>

<style lang='scss' scoped>
.container {
    height: 530px;

    .card {
        width: 100%;
        height: 100%;

        .img {
            width: 200px;
            height: 200px;
        }
    }
}

.cardbar {
    margin-top: -25px;
    display: flex;
    justify-content: space-around;
}

.cardName {
    margin-top: -200px;
}

.version {
    margin-left: -10px;
}

.selectButton {
    margin-top: 40px;
    margin-left: 170px;
}

.imglock {
    width: 100px;
    margin-left: 50px;
    margin-top: -60px;
}

.ellipsis {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.lockIcon {
    color: #ff00ff77;
    width: 80px;
    height: 80px;
}
</style>