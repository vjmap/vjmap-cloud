<template>
    <el-form ref="formRef" :model="form" label-width="150px">
        <el-form-item>
            <el-tag class="mx-1" type=""  effect="dark">{{ t('permission.mapIdLabel') }} {{mapId}}</el-tag>
        </el-form-item>

        <el-form-item :label="opType == 0 ? t('permission.superKeyOrPwd') : t('permission.oldPwdOrSuperKey')" >
            <el-input v-model="form.oldPassword" type="password"   show-password></el-input>
        </el-form-item>
       
        <el-form-item :label="t('permission.newPwd')" v-if="opType <= 1 ">
            <el-input v-model="form.newPassword1" type="password"   show-password></el-input>
        </el-form-item>

        <el-form-item :label="t('permission.newPwdConfirm')" v-if="opType <= 1">
            <el-input v-model="form.newPassword2" type="password"   show-password></el-input>
        </el-form-item>

        <el-form-item label="accessKey" v-if="opType >= 2 ">
            <el-input v-model="form.accessKey" readonly="true"></el-input>
        </el-form-item>

        <el-form-item>
            <el-tag class="mx-1" type="success"  v-if="opType == 1 ">{{ t('permission.emptyPwdTip') }}</el-tag>
            <el-tag class="mx-1" type="success"  v-if="opType >= 2 ">{{ t('permission.accessKeyTip') }}</el-tag>
            <el-tag class="mx-1" type="success"  v-if="opType >= 2 ">{{ t('permission.accessKeyCode') }}</el-tag>
        </el-form-item>

        <el-form-item>
            <el-tag class="mx-1" type="danger" >{{ t('permission.superKeyTip') }}</el-tag>
            <el-tag class="mx-1" type="" >{{ t('permission.secretKeyTip') }}</el-tag>
            <el-tag class="mx-1" type="warning" >{{ t('permission.accessKeyPermTip') }}</el-tag>
        </el-form-item>

        <el-form-item>
            <el-button type="primary" @click="getAccessKey" v-if="opType == 2">{{ t('permission.getAccessKey') }}</el-button>
            <el-button type="primary" @click="resetAccessKey" v-if="opType == 3">{{ t('permission.resetAccessKey') }}</el-button>
            <el-button type="primary" @click="confirm" v-if="opType <= 1">{{ t('permission.confirm') }}</el-button>
            <el-button  @click="close">{{ t('permission.exit') }}</el-button>
        </el-form-item>
    </el-form>
</template>


<script setup lang="ts">
import vjmap from 'vjmap';
import { onMounted, reactive, toRaw } from 'vue'
import { useI18n } from 'vue-i18n'
import { i18n } from '~/i18n'
import { showConfirm, showError } from '~/utils/ui';

const { t } = useI18n();
const props = defineProps({
    dialogify: {
        type: Object,
        required: false,
        default: () => ({
            width: '400px',
            title: i18n.global.t('permission.title')
        })
    },
    opType: { // 0 设置密码 1 修改密码  2 获取accessKey 3 重置accesskey
        type: Number,
        required: true,
        default: 0,
    },
    svc: { 
        type: Object,
        required: true
    },
    mapId: { 
        type: String,
        required: true
    }
})

const emit = defineEmits(['confirm', 'cancel'])

const form = reactive({
    oldPassword: '',
    newPassword1: '',
    newPassword2: '',
    accessKey: ''
})
onMounted(() => {
})
const close = () => {
    emit('cancel', null)
}

const confirm = async () => {
    if (props.opType == 0 || props.opType == 1) {
        // 修改密码
        let pwd = form.oldPassword;
        if (pwd.length < 6) {
            showError(props.opType == 0 ? i18n.global.t('permission.pwdLengthSet') : i18n.global.t('permission.pwdLengthModify'));
            return;
        }
        if (form.newPassword1 != form.newPassword2) {
            showError(i18n.global.t('permission.pwdMismatch'));
            return;
        }
        if (form.newPassword1 != "" && (form.newPassword1.length < 6 || form.newPassword1.length >= 16) ) {
            showError(i18n.global.t('permission.newPwdLength'));
            return;
        }
        let svc = props.svc as vjmap.Service;
        try {
            svc.addSecretKey(pwd);
            let res = await svc.cmdSetMapPassword(props.mapId, svc.pwdToSecretKey(pwd), svc.pwdToSecretKey(form.newPassword1));
            if (res.status !== true) {
                showError(i18n.global.t('permission.modifyFailed'));
            }
            emit('confirm', {res} )
        } catch (error) {
            showError(i18n.global.t('permission.error'), error);
        }
    }
}

const getAccessKey = async ()=> {
    let pwd = form.oldPassword;
    if (pwd.length < 6) {
        showError(i18n.global.t('permission.pwdLengthGet'));
        return;
    }
    let svc = props.svc as vjmap.Service;
    try {
        svc.addSecretKey(pwd);
        let res = await svc.cmdGetAccessKey(props.mapId, svc.pwdToSecretKey(pwd));
        if (res.error) {
            showError(res.reason);
        } else {
            form.accessKey = res.accessKey;
        }
        
    } catch (error) {
        showError(i18n.global.t('permission.error'), error);
    }
    
}

const resetAccessKey = async ()=> {
    try {
        await showConfirm(i18n.global.t('permission.confirmResetAccessKey'));
        let pwd = form.oldPassword;
        if (pwd.length < 6) {
            showError(i18n.global.t('permission.pwdLengthGet'));
            return;
        }
        let svc = props.svc as vjmap.Service;
        svc.addSecretKey(pwd);
        let res = await svc.cmdResetAccessKey(props.mapId, svc.pwdToSecretKey(pwd));
        if (res.error) {
            showError(res.reason);
        } else {
            form.accessKey = res.accessKey;
        }
        
    } catch (error) {
        showError(i18n.global.t('permission.error'), error);
    }
}
</script>

