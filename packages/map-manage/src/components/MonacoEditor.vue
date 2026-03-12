<template>
  <div ref="container" :style="style"></div>
</template>

<script setup lang="ts">
import { onMounted, ref, Ref, onUnmounted, watch, toRefs } from 'vue';
import { useResizeObserver, useStorage, useDebounceFn } from '@vueuse/core';
// Import monaco
// https://github.com/vitejs/vite/discussions/1791
import * as monaco from 'monaco-editor';
import editorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker';
import jsonWorker from 'monaco-editor/esm/vs/language/json/json.worker?worker';
import cssWorker from 'monaco-editor/esm/vs/language/css/css.worker?worker';
import htmlWorker from 'monaco-editor/esm/vs/language/html/html.worker?worker';
import tsWorker from 'monaco-editor/esm/vs/language/typescript/ts.worker?worker';
import vjmapTs from 'vjmap/dist/vjmap.d.ts?raw'

const props = defineProps({
  style: {
    type: Object,
    required: false,
    default: {}
  },
  isDark: {
    type: Boolean,
    required: false,
    default: true
  },
  language: {
    type: String,
    required: false,
    default: 'json'
  },
  value: {
    type: String,
    required: false,
    default: ''
  }
})

// @ts-ignore
self.MonacoEnvironment = {
  getWorker(_: string, label: string) {
    if (label === 'json') {
      return new jsonWorker();
    }
    if (label === 'css' || label === 'scss' || label === 'less') {
      return new cssWorker();
    }
    if (label === 'html' || label === 'handlebars' || label === 'razor') {
      return new htmlWorker();
    }
    if (label === 'typescript' || label === 'javascript') {
      return new tsWorker();
    }
    return new editorWorker();
  },
};
const container = ref<HTMLDivElement | null>(null);
let editor: monaco.editor.IStandaloneCodeEditor;
const isDark = props.isDark;
const language = props.language;
const editorValue:Ref<Record<string,any>> = ref({});
const emit =
  defineEmits<(e: 'change', payload: typeof editorValue.value) => void>();
onMounted(() => {
  // extra libraries
  monaco.languages.typescript.javascriptDefaults.addExtraLib(vjmapTs, 'ts:vjmap.d.ts');

  // 把map做为全局对象加入
  let mapDefine = `
  declare var map:vjmap.Map;
  `
  monaco.languages.typescript.javascriptDefaults.addExtraLib(mapDefine, 'ts:map.d.ts');

  editor = monaco.editor.create(container.value!, {
    language: language,
    theme: isDark ? 'vs-dark' : 'vs',
    automaticLayout: true,
    minimap: {
      enabled: true
    },
    smoothScrolling: true,
    scrollBeyondLastLine: false,
    contextmenu: true,
    wordWrap:'on',
    formatOnPaste: true
  });
  editor.setValue(props.value);
  emit('change', editorValue.value);
  editor.onDidChangeModelContent(
    useDebounceFn(() => {
      emit('change', editorValue.value);
    }, 500)
  );
});

const editorObserver = useResizeObserver(container, () => {
  editor.layout();
});
onUnmounted(() => {
  editor?.dispose();
  editorObserver.stop();
});

const setValue = (value: string) => {
  editor.setValue(value);
}

const getValue = () => {
  return editor.getValue();
}

defineExpose(
  {
    setValue,
    getValue
  }
)
</script>