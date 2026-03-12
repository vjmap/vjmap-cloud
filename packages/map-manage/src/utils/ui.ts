import { ElMessageBox, ElMessage } from 'element-plus'
import type { Emitter }  from 'mitt';
import mitt from 'mitt';
import { Service } from 'vjmap';
import { i18n } from '~/i18n';
export const emitter: Emitter<any> = mitt();

const t = (key: string, named?: Record<string, any>) => i18n.global.t(key, named ?? {}) as string;

export const showError = (tip: string, e?: any) => {
    ElMessage.error(tip + (e ? (e.message || e.response || JSON.stringify(e).substring(0, 80)) : ''))
}

export const getInput = async (title: string, content: string, input?: string, inputPattern?: RegExp, inputErrorMessage?: string) => {
    return new Promise((resolve, reject) => {
        ElMessageBox.prompt(title, content, {
            confirmButtonText: t('ui.confirmBtn'),
            cancelButtonText: t('ui.cancelBtn'),
            inputPattern:inputPattern,
            inputErrorMessage,
            inputValue: input ?? ''
          })
        .then(({ value }) => {
            resolve(value)
        })
        .catch(() => {
            reject("cancel")
        })
    })
}

export const showConfirm =  async (content: string, title?: string) => {
    return await ElMessageBox.confirm(
      content,
      title ?? t('ui.tipTitle'),
      {
        confirmButtonText: t('ui.confirmBtn'),
        cancelButtonText: t('ui.cancelBtn'),
        type: 'warning',
        draggable: true,
      }
    )
  }

  export function sleep(ms?: number) {
    return new Promise(resolve => setTimeout(resolve, ms ?? 100))
  }

  export function inputPassword(svc?: Service, tip?: string, mapId?: string) : Promise<string> {
   return new Promise((resolve) => {
    ElMessageBox.prompt(`${tip ?? t('ui.inputPwdPlaceholder')}`,  `${mapId ?? ''} ${t('ui.inputPwdTitle')}`, {
      confirmButtonText: t('ui.confirmBtn'),
      cancelButtonText: t('ui.cancelBtn'),
      inputType: "password"
  })
  .then(({ value }) => {
      if (svc) {
        svc.addSecretKey(value);
      }
      resolve(value) ;
  })
  .catch(() => {
      resolve('') ;
  })
  });
}

export const isMobile = () => {
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
}
