<template>
    <el-page-header :title="t('upload.pageTitle')" @back="goBack" />
    <div class="uploadfile-wrapper">
        <el-upload
            class="upload-demo"
            drag
            :accept="acceptFormat"
            action="#"
            :auto-upload="false"
            :on-change="onChangeFile"
            v-loading="loading"
            :element-loading-text="t('upload.loading')"
            v-if="!isSetting"
        >
            <el-icon class="el-icon--upload" color="#0000ff">
                <upload-filled />
            </el-icon>
            <div class="el-upload__text">
                {{ t('upload.dragText') }}
                <em>{{ t('upload.dragClick') }}</em>
            </div>
            <template #tip>
                <div class="el-upload__tip">{{ t('upload.tipCad') }}</div>
                <div class="el-upload__tip">{{ supportImageFormat }}</div>
            </template>
        </el-upload>
        <div v-else>
            <el-form
                label-width="130px"
                :model="form"
                :rules="rules"
                ref="ruleFormRef"
                v-loading="opening"
                :element-loading-text="t('upload.opening')"
            >
                <el-form-item :label="t('upload.mapName')" prop="mapId">
                    <el-input v-model="form.mapId" :readonly="!!isUpdateMap"></el-input>
                </el-form-item>

                <el-form-item>
                    <el-tag class="ml-2">{{ t('upload.mapNameHint') }}</el-tag>
                </el-form-item>

                <el-form-item :label="t('upload.needPassword')" v-if="!isUpdateMap">
                    <el-switch
                        v-model="isPasswordProtection"
                        inline-prompt
                        :active-text="t('common.yes')"
                        :inactive-text="t('common.no')"
                    />
                </el-form-item>

                <el-form-item :label="t('upload.password')" v-if="isPasswordProtection && !isUpdateMap" prop="password">
                    <el-input v-model="form.password" type="password" placeholder="Please input password" show-password></el-input>
                </el-form-item>

                <el-form-item :label="t('upload.passwordConfirm')" v-if="isPasswordProtection && !isUpdateMap" prop="password2">
                    <el-input v-model="form.password2" type="password" placeholder="Please input password" show-password></el-input>
                </el-form-item>

                <el-form-item :label="t('upload.openWay')" v-if="maptype == ''">
                    <el-radio-group v-model="form.openway">
                        <el-radio-button :value="t('upload.openWayDirect')">{{ t('upload.openWayDirect') }}</el-radio-button>
                        <el-radio-button :value="t('upload.openWayRaster')">{{ t('upload.openWayRaster') }}</el-radio-button>
                        <el-radio-button :value="t('upload.openWayVector')">{{ t('upload.openWayVector') }}</el-radio-button>
                    </el-radio-group>
                </el-form-item>

                <el-form-item :label="t('upload.moreSetting')" v-if="maptype == ''">
                    <el-switch
                        v-model="form.isMoreSetting"
                        inline-prompt
                        :active-text="t('common.yes')"
                        :inactive-text="t('common.no')"
                    />
                </el-form-item>

                <el-form-item :label="t('upload.noDefaultTtf')" v-if="form.isMoreSetting && maptype == ''">
                    <el-switch v-model="form.notUseDefaultTtfFont" inline-prompt :active-text="t('common.yes')" :inactive-text="t('common.no')" />
                </el-form-item>
                <el-form-item :label="t('upload.noDefaultShx')" v-if="form.isMoreSetting && maptype == ''">
                    <el-switch v-model="form.notUseDefaultShxFont" inline-prompt :active-text="t('common.yes')" :inactive-text="t('common.no')" />
                </el-form-item>
                <el-form-item :label="t('upload.noReplaceLineType')" v-if="form.isMoreSetting && maptype == ''">
                    <el-switch v-model="form.notReplaceLineType" inline-prompt :active-text="t('common.yes')" :inactive-text="t('common.no')" />
                </el-form-item>
                <el-form-item :label="t('upload.recoverFile')" v-if="form.isMoreSetting && maptype == ''">
                    <el-switch v-model="form.recoverFile" inline-prompt :active-text="t('common.yes')" :inactive-text="t('common.no')" />
                </el-form-item>
                <el-form-item :label="t('upload.view3d')" v-if="form.isMoreSetting && maptype == ''">
                    <el-radio-group v-model="form.open3dview">
                        <el-radio :value="0">{{ t('upload.view3dAuto') }}</el-radio>
                        <el-radio :value="1">{{ t('upload.view3dYes') }}</el-radio>
                        <el-radio :value="2">{{ t('upload.view3dNo') }}</el-radio>
                    </el-radio-group>
                </el-form-item>
                <el-form-item :label="t('upload.fontReplaceRule')" v-if="form.isMoreSetting && maptype == ''">
                    <el-input v-model="form.fontReplaceRule"></el-input>
                </el-form-item>
                <el-form-item :label="t('upload.mapInitViewErrMaxRatio')" v-if="form.isMoreSetting && maptype == ''">
                    <el-input v-model="form.mapInitViewErrMaxRatio"></el-input>
                </el-form-item>

                <el-form-item :label="t('upload.imageLeft')" v-if="maptype == 'image'" prop="imageLeft">
                    <el-input v-model="form.imageLeft" :placeholder="t('upload.imageLeftPlaceholder')"></el-input>
                </el-form-item>

                <el-form-item :label="t('upload.imageTop')" v-if="maptype == 'image'" prop="imageTop">
                    <el-input v-model="form.imageTop" :placeholder="t('upload.imageTopPlaceholder')"></el-input>
                </el-form-item>

                <el-form-item :label="t('upload.imageResolution')" v-if="maptype == 'image'" prop="imageResolution">
                    <el-input v-model="form.imageResolution" :placeholder="t('upload.imageResolutionPlaceholder')"></el-input>
                </el-form-item>

                <el-form-item v-if="maptype == '' && !form.isMoreSetting">
                    <el-tag class="ml-2">{{ t('upload.hintRaster') }}</el-tag>
                </el-form-item>

                <el-form-item v-if="maptype == '' && !form.isMoreSetting">
                    <el-tag class="ml-2">{{ t('upload.hintDirect') }}</el-tag>
                </el-form-item>

                <el-form-item v-if="maptype == 'image'">
                    <el-tag class="ml-2">{{ t('upload.imageType') }}</el-tag>
                </el-form-item>

                <el-form-item>
                    <el-tag class="ml-2" type="warning">{{ t('upload.warnPrivacy') }}</el-tag>
                </el-form-item>
                <el-form-item>
                    <el-button type="primary" @click="submitForm(ruleFormRef)">{{ t('common.confirm') }}</el-button>
                    <el-button @click="cancelForm(ruleFormRef)">{{ t('common.cancel') }}</el-button>
                </el-form-item>
            </el-form>
        </div>
    </div>
</template>

<script setup lang="ts">
import { UploadFilled } from '@element-plus/icons-vue'
import { useRouter } from 'vue-router'
import { useRoute } from 'vue-router'
import { useLocalePath } from '~/composables/useLocalePath'
import { useI18n } from 'vue-i18n'
import vjmap, { IOpenMapParam } from 'vjmap'
import { useAppStore } from '~/store/app'
import { reactive, ref, onMounted } from 'vue';
import { showError } from '~/utils/ui'
import { ElMessageBox } from 'element-plus'

const ruleFormRef = ref();
const loading = ref(false);
const opening = ref(false);
const isSetting = ref(false);
const isPasswordProtection = ref(false);
const supportImageFormat = ref('');
const acceptFormat = ref(".dwg,.dxf");

const { t } = useI18n();
const app = useAppStore();
const router = useRouter();
const route = useRoute();
const { localePath } = useLocalePath();
const form = reactive({
    mapId: '',
    password: '',
    password2: '',
    openway: t('upload.openWayRaster'),
    isMoreSetting: false,
    notUseDefaultTtfFont: false,
    notUseDefaultShxFont: false,
    notReplaceLineType: false,
    fontReplaceRule: '',
    mapInitViewErrMaxRatio: 16,
    imageLeft: '',
    imageTop: '',
    imageResolution: '',
    open3dview: 0,
    recoverFile: false
})

const validateName = (rule: any, value: any, callback: any) => {
    let reg= /[0-9A-Za-z_]{2,40}$/
      if(value.length > 40 || !reg.test(value)){callback(new Error(t('upload.validateMapId')))
    }else{
      callback()
    }
}

const validatePwd = (rule: any, value: any, callback: any) => {
      if(value.length >= 16 || value.length < 6){callback(new Error(t('upload.validatePwdLen')))
    }else{
      callback()
    }
}

const rules = reactive({
    mapId: [
        {
            required: true,
            message: t('upload.validateRequired'),
            trigger: 'blur',
        },
        { validator: validateName, trigger: 'blur' }
    ],
    password: [
        {
            required: true,
            message: t('upload.validateRequired'),
            trigger: 'blur',
        },
        { validator: validatePwd, trigger: 'blur' }
    ],
    password2: [
        {
            required: true,
            message: t('upload.validateRequired'),
            trigger: 'blur',
        },
        { validator: validatePwd, trigger: 'blur' }
    ]
})


let fileid = ref(''); // 文件ID
let uploadname = ref(''); // 上传的文件名
let updateMapId = ref(''); // 更新的图名称
let isUpdateMap = ref(false); // 是否为更新地图
let maptype = ref(''); // 地图类型，空为cad类型,image为图像类型
let mapfrom: string | undefined; // 地图来源
let mapdependencies: string | undefined; // 地图依赖
let subfrom: string | undefined; // 地图来源参数(这是子项的设置，与mapfrom不同的是，这个没有转化为基础图形，有可能还有依赖关系）.如与mapfrom一样的话，则为空 
let subdependencies: string | undefined; // 地图依赖项(这是子项的设置，与mapdependencies不同的是，这个没有转化为基础图形，有可能还有依赖关系）.如与mapdependencies一样的话，则为空  

let svc = new vjmap.Service(app.serviceUrl, app.accessToken);
// 切换至指定工作区
svc.switchWorkspace(app.curWorkspace);
if (app.accessKey) {
    app.accessKey.split(";").map((key: string)=> svc.addAccessKey(key));
}
const goBack = () => {
    router.push(localePath('/'))
}

onMounted(async () => {
    await app.getServerConfig();
    if (route.query?.mapid) {
        updateMapId.value = route.query.mapid as string;
        isUpdateMap.value = true;
    }
    if (route.query?.isNewMapId && route.query.isNewMapId == "true") {
        // 如果路由中传了isNewMapId=true，表示是新建，非更新地图
        isUpdateMap.value = false; // 是新建，非更新地图
    } 
    if (route.query?.fileid) {
        fileid.value = route.query.fileid as string;
        uploadname.value = route.query.fileid as string;
        if (route.query?.mapid) {
            form.mapId = route.query?.mapid as string;
        }
         if (route.query?.mapfrom) {
            mapfrom = decodeURIComponent(route.query?.mapfrom as string);
        }
        if (route.query?.mapdependencies) {
            mapdependencies = decodeURIComponent(route.query?.mapdependencies as string);
        }
        if (route.query?.subfrom) {
            subfrom = decodeURIComponent(route.query?.subfrom as string);
        }
        if (route.query?.subdependencies) {
            subdependencies = decodeURIComponent(route.query?.subdependencies as string);
        }
        isSetting.value = true; // 直接进入设置界面
    }
    let formats = await svc.cmdGetSupportFormat();
    acceptFormat.value = '';
    if (formats.cad) {
        acceptFormat.value = formats.cad.split(";").map((f: string) => '.' + f).join(",")
    }
    if (formats.image) {
        supportImageFormat.value = t('upload.tipImage') + formats.image;
        acceptFormat.value += "," + formats.image.split(";").map((f: string) => '.' + f).join(",")
    }
});

const onChangeFile = async (file: any) => {
    if (!file) return;
    loading.value = true; // 准备上传
    try {
        let res = await svc.uploadMap(file.raw);
        if (res.error) {
            showError(t('upload.uploadFailed'), res.error)
            loading.value = false;
            return
        }
        loading.value = false; // 上传成功
        isSetting.value = true;
        if (!!isUpdateMap.value) {
            form.mapId = updateMapId.value
        } else {
            form.mapId = res.mapid;
        }
        
        fileid.value = res.fileid;
        uploadname.value = res.uploadname;
        if (res.maptype == "cad") res.maptype = '';
        maptype.value = res.maptype ?? '';
    } catch (error) {
        loading.value = false; // 上传失败
        showError(t('upload.uploadFailed'), error)
    }
}


const submitForm = (formEl: any) => {
    if (!formEl) return
    formEl.validate((valid: boolean) => {
        if (valid && isPasswordProtection.value && form.password != form.password2) {
            showError(t('upload.validatePwdMismatch'))
            return false
        }
        if (valid) {
            openUpdateMap();
        } else {
             showError(t('upload.uploadFailed'))
            return false
        }
    })
}


const openUpdateMap = async () => {
    opening.value = true
    try {
        let mapopenway = form.openway === t('upload.openWayDirect') ? vjmap.MapOpenWay.Memory : vjmap.MapOpenWay.GeomRender
        let fontReplaceRule;
        try {
            // 如果有字体替换规则
            if (form.fontReplaceRule) fontReplaceRule = JSON.parse(form.fontReplaceRule)
        } catch (e) {}

        let extData: any;
        if (form.recoverFile) {
            extData = extData || {};
            extData.recoverFile = true;
        }
    
        let res: IOpenMapParam = {
            mapid: form.mapId,
            fileid: fileid.value,
            uploadname: uploadname.value,
            style: vjmap.openMapDarkStyle(),// div为深色背景颜色时，这里也传深色背景样式
            mapopenway,
            mapfrom,
            mapdependencies,
            subfrom,
            subdependencies,
            imageLeft: form.imageLeft ? +form.imageLeft : undefined,
            imageTop: form.imageTop ? +form.imageTop : undefined,
            imageResolution: form.imageResolution ? +form.imageResolution : undefined,
            /** 不使用缺省的字体文件，将使用缺省的型文件来代替字体文件.. */
            notUseDefaultTtfFont: form.notUseDefaultTtfFont === true ? true : undefined,
            /** 不使用缺省的型文字文件，将使用缺省的字体来代替型文件. */
            notUseDefaultShxFont: form.notUseDefaultShxFont === true ? true : undefined,
            /** 不自动替换线型. */
            notReplaceLineType: form.notReplaceLineType === true ? true : undefined,
            /** 使用3d视图打开 (默认自动)*/
            open3dview: form.open3dview === 0 ? undefined : (form.open3dview === 1 ? true : false ),
            /* 字符替换规则. openMap返回的字段findFonts为系统查找的字体替换规则。如需修改默认的话，请传入替换的字体规则，如fontReplaceRule: {"tssdeng.shx_1": "_default_.ttc"} */
            // @ts-ignore
            fontReplaceRule: fontReplaceRule,
            // 地图显示小点时范围需自动处理比例
            // @ts-ignore
            mapInitViewErrMaxRatio: form.mapInitViewErrMaxRatio,
            extData,
            // 如果有密码保护的图，要求输入密码回调，如果不传回调函数的话，将用系统的prompt提示输入
            cbInputPassword: (param: {
                    mapid: string;
                    isPasswordError: boolean;
                    tryPasswordCount: number;
                    result: any;
            }): Promise<string> => {
                return new Promise((resolve) => {
                    if (param.tryPasswordCount > 3) {
                        resolve('');// 如果密码重试次数超过三次
                    } else {
                        ElMessageBox.prompt(t('ui.inputPwdPlaceholder'), `打开图 ${param.mapid} ${t('ui.inputPwdTitle')}`, {
                            confirmButtonText: t('ui.confirmBtn'),
                            cancelButtonText: t('ui.cancelBtn'),
                            inputType: "password"
                        })
                        .then(({ value }) => {
                            resolve(value) ;
                        })
                        .catch(() => {
                            resolve('') ;
                        })
                    }
                })
            }
        }
        //console.log(form, res)
        let data;
        if (!!isUpdateMap.value) {
          // 如果传了图名称，是更新图形
          data = await svc.updateMap(res);
        } else {
          // 新建图形
          if (isPasswordProtection && form.password.length >= 6) {
            // 如果有密码
            res.secretKey = svc.pwdToSecretKey(form.password) ;// 把密码明码转成秘钥
          }
          data = await svc.openMap(res);
        }
        opening.value = false;
        if (data.error) {
            showError(t('upload.uploadFailed'), data.error)
        } else {
            app.addMyMapId(form.mapId); // 保存我上存的图形ID
            let isVector = form.openway === t('upload.openWayVector') ? "true": "false";
            goMap(form.mapId, mapopenway, isVector);
        }
    } catch (error) {
        opening.value = false;
        showError(t('upload.uploadFailed'), error)
    }
}

const goMap = (mapid: string, mapopenway: string, vector: string) => {
    router.push({
        path: localePath('/map/' + mapid),
        query: {
            mapopenway,
            vector
        }
    })
}

const cancelForm = (formEl: any) => {
    if (!formEl) return
    formEl.resetFields();
    isSetting.value = false;
}
</script>

<style scoped>
.uploadfile-wrapper {
    height: 800px;
    display: flex;
    justify-content: center;
    align-items: top;
    padding: 10px;
}

 :deep .el-upload-dragger {
    border: 1px dashed #2b47e7 !important;
}
</style>