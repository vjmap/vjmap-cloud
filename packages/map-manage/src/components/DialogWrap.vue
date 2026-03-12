<template>
  <!-- <teleport to="body"> -->
  <el-dialog
    :title="dialogTitle"
    v-model="dialogVisible"
    :append-to-body="true"
    :destroy-on-close="true"
    @open="open"
    @closed="closed"
    draggable
    v-bind="dialogProps"
    :class="customClass"
    :close-on-press-escape = "false"
    ref="elDialogVm"
  >
    <template #default>
      <component :is="is" @cancel="cancel" @confirm="confirm" v-bind="$attrs"></component>
    </template>
    <template v-if="$slots.footer || showBtn" #footer>
      <span v-if="showBtn" class="dialog-footer">
        <el-button v-if="displayCancelText" @click="cancel()">{{ displayCancelText }}</el-button>
        <el-button v-if="displayConfirmText" type="primary" @click="confirm()">{{ displayConfirmText }}</el-button>
      </span>
    </template>
  </el-dialog>
  <!-- </teleport> -->
</template>

<script lang="ts">
import {
  defineComponent,
  reactive,
  computed,
  ref,
  toRefs,
  PropType,
  Component,
  watch,
  nextTick,
  getCurrentInstance,
} from 'vue';
import { useI18n } from 'vue-i18n';
import { ElDialog, ElButton } from 'element-plus';
import Dialog, { ElDialogProps } from '~/lib/dialog/Dialog';

export default defineComponent({
  name: 'dialog-wrap',
  components: { ElDialog, ElButton },
  props: {
    dialogVm: {
      type: Object as PropType<InstanceType<typeof Dialog>>,
      required: true,
    },
    dialogProps: {
      type: Object as PropType<ElDialogProps>,
      default: () => ({}),
    },
    showBtn: {
      type: Boolean,
      default: false,
    },
    cancelText: {
      type: String,
      default: '',
    },
    confirmText: {
      type: String,
      default: '',
    },
    is: {
      type: Object as PropType<Component>,
      required: true,
    },
    noTitle: {
      type: Boolean,
      default: false,
    },

  },
  inheritAttrs: false,
  setup(props, { emit }) {
    const { t } = useI18n();
    const elDialogVm = ref<typeof ElDialog>();
    const dialogTitle = computed(() => (props.dialogProps?.title as string) || t('common.tip'));
    const displayCancelText = computed(() => props.cancelText || t('common.cancel'));
    const displayConfirmText = computed(() => props.confirmText || t('common.confirm'));
    const state = reactive({
      dialogVisible: false,
      isCancelOrConfirm: false, // 用于判断是从哪里触发的关闭
    });
    const customClass = computed(() => {
      const noTitleClass = props.noTitle ? 'no-title' : '';
      const _customClass = props.dialogProps?.customClass ? props.dialogProps.customClass : 'has-title';
      return `${noTitleClass} ${_customClass}`;
    });
    const cancel = async (...args: any[]) => {
      state.dialogVisible = false;
      state.isCancelOrConfirm = true;
      props.dialogVm.onCancel(...args);
    };

    const confirm = async (...args: any[]) => {
      state.dialogVisible = false;
      state.isCancelOrConfirm = true;
      props.dialogVm.onConfirm(...args);
    };

    const open = () => {
      props.dialogVm.onOpen({ elDialogVm: elDialogVm.value! });
    };

    const closed = () => {
      const payload: { isClose?: boolean, elDialogVm: typeof ElDialog } = {
        elDialogVm: elDialogVm.value!,
      };
      if (!state.isCancelOrConfirm) {
        // 非取消确认按钮触发的关闭
        payload.isClose = true;
      }
      props.dialogVm.onClosed(payload);
    };


    return {
      ...toRefs(state),
      customClass,
      elDialogVm,
      dialogTitle,
      displayCancelText,
      displayConfirmText,
      cancel,
      confirm,
      // close,
      open,
      closed,
    };
  },
});
</script>
<style lang="scss">
.no-title {
  .el-dialog__header {
    padding: 0;
    .el-dialog__title {
      display: none;
    }
  }
}
.el-dialog.no-padding {
  .el-dialog__body {
    padding: 0 !important;
  }
}
.with-common-border-radius {
  border-radius: 4px;
  overflow: hidden;
}

.has-title {
  .el-dialog__body  {
        padding: 6px !important;
    }
    .el-dialog__header {
        padding: 6px !important;
    }

    .el-dialog__headerbtn {
        width: 30px;
        height: 30px;
    }

    .el-dialog__footer {
      padding: 6px;
    }
}

</style>
