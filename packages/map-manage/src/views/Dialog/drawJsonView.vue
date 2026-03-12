<template>
    <div>
        <monaco-editor ref="dataEditor" :style="{height: '400px'}" :value="json"></monaco-editor>
        <div v-if="showFooterButton" style="text-align: right; margin-top: 10px;">
            <el-switch
                v-model="isShowAsArray"
                style="margin-right: 50px;"
                :active-text="t('drawJsonView.coordArrayFormat')"
                @change="toggleFormat"
            />
            <el-button @click="close">{{ t('common.cancel') }}</el-button>
            <el-button type="primary" @click="confirm">{{ t('common.confirm') }}</el-button>
        </div>
      
    </div>
</template>


<script setup lang="ts">
import { ElButton } from 'element-plus'
import { ref, defineProps, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { i18n } from '~/i18n';
import MonacoEditor from '~/components/MonacoEditor.vue'

const { t } = useI18n();
const props = defineProps({
    dialogify: {
        type: Object,
        required: false,
        default: () => ({
            width: '700px',
            title: i18n.global.t('drawJsonView.title')
        })
    },
    json: {
        type: String,
        required: false,
        default: ''
    },
    showFooterButton: {
        type: Boolean,
        required: false,
        default: false
    },
    showAsArray: {
        type: Boolean,
        required: false,
        default: false
    }
})
const isShowAsArray = ref(props.showAsArray);
let dataEditor = ref(null);
const emit = defineEmits(['confirm', 'cancel'])

const confirm = () => {
    let dataEditorValue = (dataEditor.value as any).getValue();
    emit('confirm', dataEditorValue)
}

const close = () => {
    emit('cancel')
}

const toggleFormat = () => {
   let editor = dataEditor.value as any;
   let value = editor.getValue();
   if (!value) {
    editor.setValue();
   }
   let json = value ? JSON.parse(value): null;
   if (isShowAsArray.value) {
    json = json.features.map((feature: any) => {
        let elevations = feature.properties.elevations || [];
        let coordinates = feature.geometry.coordinates;
        let paths = [];
        for (let i = 0; i < coordinates.length; i++) {
            paths.push([coordinates[i][0], coordinates[i][1], elevations[i] || 0]);
        }
        let data =  {
            "paths": paths,
            name: feature.properties.name || '',
            ...feature.properties,
        };
        delete data.elevations;
        return data;
    });
   } else {
    
    json = json.map((feature: any) => {
        let paths = feature.paths;
        let elevations = [];
        for (let i = 0; i < paths.length; i++) {
            elevations.push(paths[i][2] || 0);
            paths[i] = [paths[i][0], paths[i][1]];
        }
        delete feature.paths;
        return {
            "type": "Feature",
            "geometry": {
                "coordinates": paths,
                "type": "LineString"
            },
            "properties": {
                ...feature.properties,
                elevations: elevations
            }
        };
    });
    json = {
        "type": "FeatureCollection",
        "features": json
    };
   }
   editor.setValue(JSON.stringify(json, null, 2));
   
}



onMounted(() => {
   if (props.showAsArray) {
    toggleFormat();
   }
})
</script>

<style lang="scss">
</style>