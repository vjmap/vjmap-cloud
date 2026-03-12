<script setup lang="ts">
import { ElRow, ElCol, ElButton, ElTooltip, ElSelect, ElOption, ElTable, ElTableColumn, ElForm, ElSlider, ElFormItem, ElInput, ElInputNumber, ElSwitch, ElDivider, inputNumberEmits, ElMessageBox, ElMessage, ElDropdown, ElDropdownMenu, ElDropdownItem } from 'element-plus'
import vjmap, { Draw, Map } from 'vjmap';
import { onMounted, onUnmounted, ref, nextTick, toRaw, watch, reactive } from "vue"
import { useI18n } from 'vue-i18n'
import { i18n } from '~/i18n'
import { showError, getInput } from '../../utils/ui';
import { useAppStore } from '~/store/app'

const { t } = useI18n()
import { dialog } from '~/lib/dialog';
import { doAction, changeActionUiStatus } from '~/lib/mapAction'
import vjcommon from "vjcommon"
import { selectFeatures } from '~/lib/dataDisplay/dataBtnGroup';
import JsonView from '~/views/Dialog/JsonView.vue'
import { useDrag } from '~/lib/drag'
import { getObjectsThumbnail } from '~/utils/map';

const prop = defineProps({
  context: {
    type: Object,
    required: true
  }
})

const map = prop.context.map;

// Form data
const formData = ref({
  allowScale: true,
  scaleMin: 0.5,
  scaleMax: 2,
  allowRotation: true,
  rotationMin: 0,
  rotationMax: 360,
  sameColor: true,
  sameLayer: false,
  sameTextContent: false,
  keepLastResult: false,
  detailedLog: false,
  bounds: ''
})
const selectionMode = ref('rect')
const btnCtx = reactive({
    selectionMode
 })

const currentFeatures = ref([])
let currentResult = ref([])
// 缩略图相关
const thumbnailImage = ref('')
const isGeneratingThumbnail = ref(false)

// 配置管理相关
const showConfigList = ref(false)
const configList = ref<any[]>([])
const selectedConfigId = ref<string | null>(null)
const isLoadingConfigs = ref(false)

// 生成缩略图
const generateThumbnail = async () => {
  if (currentFeatures.value.length === 0) {
    thumbnailImage.value = ''
    return
  }
  
  try {
    isGeneratingThumbnail.value = true
    
    // 获取所有选中对象的边界
    let allBounds = null
    for (const feature of currentFeatures.value) {
      // @ts-ignore
      const bounds = vjmap.GeoBounds.fromString(feature.properties.bounds)
      if (!allBounds) {
        allBounds = bounds
      } else {
        allBounds.updateByBounds(bounds)
      }
    }
    
    if (allBounds) {
      // 生成 120x80 的缩略图
      let objectIds = currentFeatures.value.map((item: any) => item.properties.objectid)
      const base64Image = await getObjectsThumbnail(map, objectIds, allBounds, 120, 80)
      thumbnailImage.value = base64Image
    }
  } catch (error) {
    console.error('生成缩略图失败:', error)
    thumbnailImage.value = ''
  } finally {
    isGeneratingThumbnail.value = false
  }
}

// 加载配置列表
const loadConfigList = async () => {
  try {
    isLoadingConfigs.value = true
    const svc = map.getService()
    const url = svc.serviceUrl(`recognizer/list`)
    const response = await svc.httpGet(url)
    const result = response.data
    if (result.code === 0) {
      configList.value = result.data || []
    } else {
      ElMessage.error(i18n.global.t('objectDectionSetting.getConfigListFailed'))
    }
  } catch (error) {
    console.error('加载配置列表失败:', error)
    ElMessage.error(i18n.global.t('objectDectionSetting.loadConfigFailed'))
  } finally {
    isLoadingConfigs.value = false
  }
}

// 检查配置名称是否存在
const checkConfigExists = (name: string) => {
  return configList.value.some((config: any) => config.name === name)
}

let patternConfig: any = {
    "name": "",
    "sameColor": true,
    "sameLayer": false,
   
    "global": {
      "match": {
        "all": {
          "equalMatchProperty": ["color"]
        },
        "AcDbCircle": {
          "scaleMatchProperty": ["radius"]
        },
        "AcDbArc": {
          "scaleMatchProperty": ["radius"]
        },
        "AcDbLine": {
          "scaleMatchProperty": ["length"]
        },
        "AcDbText": {
          "scaleMatchProperty": ["height"]
        },
        "AcDbMText": {
          "scaleMatchProperty": ["textHeight"]
        },
        "AcDbAttribute": {
          "scaleMatchProperty": ["height"]
        },
        "AcDbAttributeDefinition": {
          "scaleMatchProperty": ["height"]
        }
      }
    },
    "rules": [
      {
        "tolerance": 0.00001,
        "translateTolerance": 0.015,
        "transform": {
          "scale": formData.value.allowScale ? {
            "min": formData.value.scaleMin,
            "max": formData.value.scaleMax
          } : false,
          "rotation": formData.value.allowRotation ? {
            "min": formData.value.rotationMin,
            "max": formData.value.rotationMax
          } : false
        },
        "referenceObjectIds": []
      }
    ]
}

// 监听配置项变化
watch(() => formData.value.allowScale, (newVal) => {
  if (!newVal) {
    // 如果不允许缩放，设置缩放范围为1
    patternConfig.rules[patternConfig.rules.length - 1].transform.scale = false;
  } else {
    patternConfig.rules[patternConfig.rules.length - 1].transform.scale = {
      "min": formData.value.scaleMin,
      "max": formData.value.scaleMax
    };
  }
});

watch(() => formData.value.scaleMin, (newVal) => {
  if (formData.value.allowScale) {
    patternConfig.rules[patternConfig.rules.length - 1].transform.scale.min = newVal;
  }
});

watch(() => formData.value.scaleMax, (newVal) => {
  if (formData.value.allowScale) {
    patternConfig.rules[patternConfig.rules.length - 1].transform.scale.max = newVal;
  }
});

watch(() => formData.value.allowRotation, (newVal) => {
  if (!newVal) {
    // 如果不允许缩放，设置缩放范围为1
    patternConfig.rules[patternConfig.rules.length - 1].transform.rotation = false;
  } else {
    patternConfig.rules[patternConfig.rules.length - 1].transform.rotation = {
      "min": formData.value.rotationMin,
      "max": formData.value.rotationMax
    };
  }
});

watch(() => formData.value.rotationMin, (newVal) => {
  if (formData.value.allowRotation) {
    if (!patternConfig.rules[patternConfig.rules.length - 1].transform.rotationRange) {
      patternConfig.rules[patternConfig.rules.length - 1].transform.rotationRange = {};
    }
    patternConfig.rules[patternConfig.rules.length - 1].transform.rotationRange.min = newVal;
  }
});

watch(() => formData.value.rotationMax, (newVal) => {
  if (formData.value.allowRotation) {
    if (!patternConfig.rules[patternConfig.rules.length - 1].transform.rotationRange) {
      patternConfig.rules[patternConfig.rules.length - 1].transform.rotationRange = {};
    }
    patternConfig.rules[patternConfig.rules.length - 1].transform.rotationRange.max = newVal;
  }
});

watch(() => formData.value.sameColor, (newVal) => {
  patternConfig.sameColor = newVal;
});

watch(() => formData.value.sameLayer, (newVal) => {
  patternConfig.sameLayer = newVal;
});

watch(() => formData.value.sameTextContent, (newVal) => {
  let entTypes = ["AcDbText", "AcDbMText", "AcDbAttribute", "AcDbAttributeDefinition"]
  patternConfig.global = patternConfig.global || {}
  patternConfig.global.match = patternConfig.global.match || {}
 
  for (let i = 0; i < entTypes.length; i++) {
    let entType = entTypes[i]
    patternConfig.global.match[entType] = patternConfig.global.match[entType] || {}
    patternConfig.global.match[entType].equalMatchProperty = patternConfig.global.match[entType].equalMatchProperty || []
    if (newVal) {
      if (!patternConfig.global.match[entType].equalMatchProperty.includes("text")) {
        patternConfig.global.match[entType].equalMatchProperty.push("text")
      }
    } else {
      patternConfig.global.match[entType].equalMatchProperty = patternConfig.global.match[entType].equalMatchProperty.filter((p: string) => p !== "text")
    }
  }
})

// 使用拖动功能
const { handleMouseDown, dragStyle } = useDrag({
  triggerSelector: '.title-bar'
});

const close = () => {
  if (prop.context && prop.context.removeControl) {
    prop.context.removeControl();
  }
  removeAntPathAnimateLine();
}

onMounted(() => {
  // 不再一开始就加载配置列表，改为按需加载
});

const select = async () => {
  removeAntPathAnimateLine()
  let result = await selectFeatures(map, null, btnCtx, false)
  if (!result || !result.features) return;
  currentFeatures.value = result.features
  patternConfig.rules[patternConfig.rules.length - 1].referenceObjectIds = result.features
  
  // 选择后生成缩略图
  await generateThumbnail()
}

const showConfig = async () => {
  let val = JSON.stringify(patternConfig, null, 4)
  let res = await dialog({
    is: JsonView,
    props: {
      json: val,
      showFooterButton: true,
      dialogify: {
        width: '700px',
        title: i18n.global.t('objectDectionSetting.configData')
      }
    },
    showBtn: false,
  })
  if (res && res.cancel) {
    return;
  }
  if (res) {
    try {
      if (res == val) {
        return;
      }
      let json = JSON.parse(res);
      patternConfig = json;
    } catch (error) {
      // 如果解析失败，则提示错误
      showError(JSON.stringify(error));
    }
  }
}

const saveConfig = async () => {
  try {
    // 确保配置列表已加载，用于检查重复名称
    if (configList.value.length === 0) {
      await loadConfigList()
    }
    
    // 获取配置名称
    const name = await getInput(i18n.global.t('objectDectionSetting.saveConfigTitle'), i18n.global.t('objectDectionSetting.saveConfigPrompt'), patternConfig.name || '')
    if (!name || typeof name !== 'string') {
      ElMessage.warning(i18n.global.t('objectDectionSetting.nameEmpty'))
      return
    }

    // 检查名称是否重复
    const exists = checkConfigExists(name)
    let shouldOverwrite = false
    
    if (exists) {
      try {
        const action = await ElMessageBox.confirm(
          i18n.global.t('objectDectionSetting.nameExists', { name }),
          i18n.global.t('objectDectionSetting.nameDuplicate'),
          {
            confirmButtonText: i18n.global.t('objectDectionSetting.overwrite'),
            cancelButtonText: i18n.global.t('objectDectionSetting.addNew'),
            distinguishCancelAndClose: true,
            type: 'warning'
          }
        )
        // 确认覆盖
        shouldOverwrite = true
        patternConfig.name = name
      } catch (error: any) {
        if (error === 'cancel') {
          patternConfig.name = name
        } else {
          // 用户点击了关闭或其他操作，取消保存
          return
        }
      }
    } else {
      patternConfig.name = name
    }

    // 如果是覆盖操作，先删除旧配置
    if (shouldOverwrite) {
      const existingConfig = configList.value.find((c: any) => c.name === name)
      if (existingConfig) {
        const svc = map.getService()
        const deleteUrl = svc.serviceUrl(`recognizer/delete?filename=${existingConfig.filePrefix}`)
        await svc.httpDel(deleteUrl)
      }
    }

    // 添加缩略图到配置中
    if (thumbnailImage.value) {
      patternConfig.thumbnail = thumbnailImage.value
    }

    const svc = map.getService()
    const url = svc.serviceUrl("recognizer/add")
    const response = await svc.httpPost(url, patternConfig)
    const result = response.data
    if (result.code === 0) {
      ElMessage.success(shouldOverwrite ? i18n.global.t('objectDectionSetting.overwriteSuccess') : i18n.global.t('objectDectionSetting.saveSuccess'))
      // 重新加载配置列表以确保数据最新
      await loadConfigList()
    } else {
      ElMessage.error(i18n.global.t('objectDectionSetting.saveFailed'))
    }
  } catch (error) {
    console.error('保存配置失败:', error)
    ElMessage.error(i18n.global.t('objectDectionSetting.saveFailed'))
  }
}

const deleteConfig = async (config?: any) => {
  try {
    // 确保配置列表已加载
    if (configList.value.length === 0) {
      await loadConfigList()
    }
    
    const targetConfig = config || configList.value.find((c: any) => c.filePrefix === selectedConfigId.value)
    if (!targetConfig) {
      ElMessage.warning(i18n.global.t('objectDectionSetting.selectConfigToDelete'))
      return
    }

    await ElMessageBox.confirm(
      i18n.global.t('objectDectionSetting.confirmDelete', { name: targetConfig.name }),
      i18n.global.t('objectDectionSetting.confirmDeleteTitle'),
      {
        confirmButtonText: i18n.global.t('objectDectionSetting.delete'),
        cancelButtonText: i18n.global.t('extractTable.cancel'),
        type: 'warning'
      }
    )

    const svc = map.getService()
    const url = svc.serviceUrl(`recognizer/delete?filename=${targetConfig.filePrefix}`)
    const response = await svc.httpDel(url)
    const result = response.data
    if (result.code === 0) {
      ElMessage.success(i18n.global.t('objectDectionSetting.deleteSuccess'))
      // 重新加载配置列表
      await loadConfigList()
      // 如果删除的是当前选中的配置，清除选中状态
      if (selectedConfigId.value === targetConfig.filePrefix) {
        selectedConfigId.value = null
      }
    } else {
      ElMessage.error(i18n.global.t('objectDectionSetting.deleteFailed'))
    }
  } catch (error) {
    if (error === 'cancel') return
    console.error('删除配置失败:', error)
    ElMessage.error(i18n.global.t('objectDectionSetting.deleteFailed'))
  }
}

const toggleConfigList = async () => {
  showConfigList.value = !showConfigList.value
  // 只有在显示配置列表时才加载数据
  if (showConfigList.value) {
    await loadConfigList()
  }
}

const selectConfig = async (config: any) => {
  try {
    selectedConfigId.value = config.filePrefix
    
    // 获取配置详细数据
    const svc = map.getService()
    const url = svc.serviceUrl(`recognizer/detail?filenames=${config.filePrefix}`)
    const response = await svc.httpGet(url)
    const result = response.data
    
    if (result.code === 0 && result.data && result.data.length > 0) {
      const configData = result.data[0]
      
      // 加载配置数据
      patternConfig = configData
      
      // 同步表单数据
      if (configData.rules && configData.rules.length > 0) {
        const rule = configData.rules[0]
        if (rule.transform) {
          if (rule.transform.scale) {
            formData.value.allowScale = true
            formData.value.scaleMin = rule.transform.scale.min || 0.5
            formData.value.scaleMax = rule.transform.scale.max || 2
          } else {
            formData.value.allowScale = false
          }
          
          if (rule.transform.rotation) {
            formData.value.allowRotation = true
            formData.value.rotationMin = rule.transform.rotation.min || 0
            formData.value.rotationMax = rule.transform.rotation.max || 360
          } else {
            formData.value.allowRotation = false
          }
        }
      }
      
      // 同步其他配置项
      formData.value.sameColor = configData.sameColor || false
      formData.value.sameLayer = configData.sameLayer || false
      
      // 更新缩略图
      if (configData.thumbnail) {
        thumbnailImage.value = configData.thumbnail
      } else {
        thumbnailImage.value = ''
      }
      currentFeatures.value = patternConfig.rules[patternConfig.rules.length - 1].referenceObjectIds
      ElMessage.success(i18n.global.t('objectDectionSetting.loadConfigSuccess', { name: config.name }))
    } else {
      ElMessage.error(i18n.global.t('objectDectionSetting.loadConfigFailed'))
    }
  } catch (error) {
    console.error('选择配置失败:', error)
    ElMessage.error(i18n.global.t('objectDectionSetting.loadConfigFailed'))
  }
}

// 查看配置详细内容
const viewConfigDetail = async (config: any) => {
  try {
    const svc = map.getService()
    const url = svc.serviceUrl(`recognizer/detail?filenames=${config.filePrefix}`)
    const response = await svc.httpGet(url)
    const result = response.data
    
    if (result.code === 0 && result.data && result.data.length > 0) {
      const configData = result.data[0]
      const val = JSON.stringify(configData, null, 4)
      
      await dialog({
        is: JsonView,
        props: {
          json: val,
          showFooterButton: false,
          dialogify: {
            width: '700px',
            title: i18n.global.t('objectDectionSetting.configDetailTitle', { name: config.name })
          }
        },
        showBtn: false,
      })
    } else {
      ElMessage.error(i18n.global.t('objectDectionSetting.getConfigDetailFailed'))
    }
  } catch (error) {
    console.error('查看配置详情失败:', error)
    ElMessage.error(i18n.global.t('objectDectionSetting.getConfigDetailFailed'))
  }
}

const showResult = async () => {
  // @ts-ignore
  let val = JSON.stringify(currentResult.value ||[], null, 4)
  await dialog({
    is: JsonView,
    props: {
      json: val,
      showFooterButton: false,
      dialogify: {
        width: '700px',
        title: i18n.global.t('objectDectionSetting.resultData')
      }
    },
    showBtn: false,
  })
}

const removeAntPathAnimateLine = () => {
  if (map._dectionAntPathAnimateLines) {
    for (let i = 0; i < map._dectionAntPathAnimateLines.length; i++) {
      map._dectionAntPathAnimateLines[i].stopAnimation();
      map._dectionAntPathAnimateLines[i].remove();
    }
    delete map._dectionAntPathAnimateLines;
  }
}

const clearAllDectionObjects = () => {
  removeAntPathAnimateLine();
}

const detectAllObjects = async () => {
  try {
    if (!formData.value.keepLastResult) {
      removeAntPathAnimateLine();
    }
    if (currentFeatures.value.length == 0) {
      ElMessage({
        type: 'error',
        message: i18n.global.t('objectDectionSetting.selectEntityFirst'),
      })
      return;
    }
    let svc = map.getService();
    ElMessage({
        type: 'success',
        message: i18n.global.t('objectDectionSetting.detecting'),
    })
    let res = await svc.execCommand("objectDetection", {
      mapid: svc.currentMapParam()?.mapid,
      version: svc.currentMapParam()?.version,
      layer: svc.currentMapParam()?.layer,
      pattern: JSON.stringify(patternConfig),
      // 可以一次匹配多个，这时候不用pattern，而用patternList
      // patternList: [JSON.stringify(patternConfig1), JSON.stringify(patternConfig2), ...]
      detailedLog: formData.value.detailedLog,
      bounds: formData.value.bounds
    }, "_null", "v1");
    currentResult.value = [];
    if (res && res.error) {
      ElMessage({
          type: 'error',
          message: res.error,
      })
      return;
    }
    if (res) currentResult.value = res.result;
    if (!res || ! res.result || res.result.length == 0) {
      ElMessage({
          type: 'warning',
          message: i18n.global.t('objectDectionSetting.noMatch'),
      })
      return;
    }
    let geoDatas = [];
    for (let i = 0; i < res.result.length; i++) {
        const bounds = vjmap.GeoBounds.fromString(res.result[i].bounds)
       
        const pts = bounds.toPointArray();
        pts.push(pts[0])

        geoDatas.push({
            points: map.toLngLat(pts.map(p => vjmap.geoPoint(p))),
            properties: {
                color: "#ff0000"
            }
        })
    }
    let antPathAnimateLine = vjmap.createAntPathAnimateLineLayer(map, geoDatas, {
        fillColor1: "#f00",
        fillColor2: formData.value.keepLastResult ? vjmap.randomColor() : "#0ff",
        canvasWidth: 128,
        canvasHeight: 32,
        frameCount: 4,
        lineWidth: 2,
        lineOpacity: 0.8
    });
    // @ts-ignore
    map._dectionAntPathAnimateLines = map._dectionAntPathAnimateLines || [];
    // @ts-ignore
    map._dectionAntPathAnimateLines.push(antPathAnimateLine);
    ElMessage({
        type: 'success',
        message: i18n.global.t('objectDectionSetting.foundCount', { count: geoDatas.length }),
    })
    // 处理识别结果
  } catch (error) {
    showError(i18n.global.t('objectDectionSetting.detectFailed') + (error as any).message);
  }
}

const pickBounds = async () => {
  let drawRect = await vjmap.Draw.actionDrawRectangle(map, {
  });
  if (drawRect.cancel) {
      return ;// 取消操作
  }
  let co = drawRect.features[0].geometry.coordinates[0];
  co = map.fromLngLat(co);
  let geoBounds = vjmap.GeoBounds.fromDataExtent(co);
  formData.value.bounds = geoBounds.toString(8)
}

</script>


<template>
  <div class="object-detection-setting-form"
    :style="dragStyle">
    <el-row :gutter="0">
      <el-col :span="24" style="padding: 0; margin: 0; width: 100%;">
        <div class="title-bar" @mousedown="handleMouseDown">
          <h2 style="margin: 4px;">{{ t('objectDectionSetting.title') }}</h2>
          <el-button @click="close" style="margin-left: 20px;">{{ t('objectDectionSetting.close') }}</el-button>
        </div>
      </el-col>
    </el-row>
    <div class="form-container">
      <el-form :model="formData" size="small" label-position="top">
        <!-- 第一行：选择按钮和选择方式 -->
        <el-row :gutter="0">
          <el-col :span="16" style="padding-right: 5px;">
            <el-button type="primary" size="small" @click="select()" style="width: 100%;">
              {{ t('objectDectionSetting.selectEntity') }}{{ currentFeatures.length > 0 ? `(${currentFeatures.length})` : '' }}
            </el-button>
          </el-col>
          <el-col :span="8" style="padding-left: 0;">
            <el-select v-model="selectionMode" :placeholder="t('objectDectionSetting.selectionMode')" style="width: 100px;">
              <el-option :label="t('objectDectionSetting.selectionRect')" value="rect"></el-option>
              <el-option :label="t('objectDectionSetting.selectionPoint')" value="point"></el-option>
              <el-option :label="t('objectDectionSetting.selectionPolygon')" value="polygon"></el-option>
            </el-select>
          </el-col>
        </el-row>

         <el-divider> </el-divider>
        <!-- 添加全局识别按钮 -->
        <el-row style="margin-top: 8px; margin-bottom: 15px;">
          <el-col :span="16">
            <el-button @click="detectAllObjects" type="success" style="width: 100%; ">
              {{ t('objectDectionSetting.smartMatch') }}{{ currentResult.length > 0 ? `(${currentResult.length})` : '' }}
            </el-button>
          </el-col>
           <el-col :span="6">
            <el-button @click="showResult" plain style="width: 100%;margin-left: 5px;">
              {{ t('objectDectionSetting.matchResult') }}
            </el-button>
          </el-col>
          <el-col :span="2">
            <el-tooltip effect="dark" placement="bottom" :content="t('objectDectionSetting.clearAllTip')">
                <el-button @click="clearAllDectionObjects" plain style="width: 100%;margin-left: 10px;">
                {{ t('objectDectionSetting.clearAll') }}
              </el-button>
          </el-tooltip>
          </el-col>
        </el-row>

        <!-- 缩略图和配置按钮行 -->
        <el-row style="margin-top: 8px;" :gutter="8">
          <el-col :span="8">
            <div class="thumbnail-container">
              <div class="thumbnail-wrapper">
                <img 
                  v-if="thumbnailImage && !isGeneratingThumbnail" 
                  :src="thumbnailImage" 
                  alt="实体缩略图"
                  class="thumbnail-image"
                />
                <div v-else-if="isGeneratingThumbnail" class="thumbnail-loading">
                  {{ t('objectDectionSetting.generating') }}
                </div>
                <div v-else class="thumbnail-placeholder">
                  <i class="el-icon-picture"></i>
                  <span>{{ t('objectDectionSetting.noPreview') }}</span>
                </div>
              </div>
            </div>
          </el-col>
          <el-col :span="16">
            <div class="config-buttons">
              <el-row :gutter="4">
                <el-col :span="18">
                  <el-button @click="showConfig" plain size="small" style="width: 100%;">
                    {{ t('objectDectionSetting.viewConfig') }}
                  </el-button>
                </el-col>
                <el-col :span="6">
                  <el-tooltip :content="t('objectDectionSetting.saveTip')" placement="top">
                    <el-button @click="saveConfig" plain size="small" style="width: 100%;" type="success">
                      {{ t('objectDectionSetting.save') }}
                    </el-button>
                  </el-tooltip>
                </el-col>
              </el-row>
              <el-row style="margin-top: 4px;">
                <el-col :span="24">
                  <el-button @click="toggleConfigList" plain size="small" style="width: 100%;" type="info">
                    {{ showConfigList ? t('objectDectionSetting.hideConfigList') : t('objectDectionSetting.showConfigList') }}{{ t('objectDectionSetting.configListSuffix') }}
                  </el-button>
                </el-col>
              </el-row>
            </div>
          </el-col>
        </el-row>

        <!-- 配置列表 -->
        <div v-if="showConfigList" class="config-list-container">
          <el-divider content-position="left">{{ t('objectDectionSetting.configListTitle') }}</el-divider>
          <div class="config-list" v-loading="isLoadingConfigs">
            <div 
              v-for="config in configList" 
              :key="config.filePrefix"
              :class="['config-item', { 'config-item-selected': selectedConfigId === config.filePrefix }]"
              @click="selectConfig(config)"
            >
              <div class="config-item-content">
                <!-- 左边缩略图 -->
                <div class="config-thumbnail">
                  <img 
                    v-if="config.thumbnail" 
                    :src="config.thumbnail" 
                    alt="配置缩略图"
                    class="config-thumbnail-image"
                  />
                  <div v-else class="config-thumbnail-placeholder">
                    <i class="el-icon-picture-outline"></i>
                  </div>
                </div>
                
                <!-- 中间信息 -->
                <div class="config-info">
                  <div class="config-name">{{ config.name || t('objectDectionSetting.unnamedConfig') }}</div>
                  <div class="config-filename">{{ t('objectDectionSetting.fileLabel') }} {{ config.filePrefix }}</div>
                </div>
                
                <!-- 右边菜单 -->
                <div class="config-menu" @click.stop>
                  <el-dropdown trigger="click" placement="bottom-end">
                    <el-button type="text" class="config-menu-btn">
                      ⋯
                    </el-button>
                    <template #dropdown>
                      <el-dropdown-menu>
                        <el-dropdown-item @click="viewConfigDetail(config)">
                          <i class="el-icon-view"></i>
                          {{ t('objectDectionSetting.viewConfigContent') }}
                        </el-dropdown-item>
                        <el-dropdown-item @click="deleteConfig(config)" class="delete-item">
                          <i class="el-icon-delete"></i>
                          {{ t('objectDectionSetting.delete') }}
                        </el-dropdown-item>
                      </el-dropdown-menu>
                    </template>
                  </el-dropdown>
                </div>
              </div>
            </div>
            <div v-if="configList.length === 0 && !isLoadingConfigs" class="config-empty">
              {{ t('objectDectionSetting.noConfigSaved') }}
            </div>
          </div>
        </div>

       
        
        <el-divider content-position="left">{{ t('objectDectionSetting.settings') }}</el-divider>
        
        <div class="inline-form-item">
          <span>{{ t('objectDectionSetting.recognitionBounds') }}</span>
          <div style="display: flex; align-items: center;">
            <el-input v-model="formData.bounds" clearable style="width: 150px;" :placeholder="t('objectDectionSetting.boundsPlaceholder')" />
            <el-button size="small" type="primary" style="margin-left: 5px;" @click="pickBounds">{{ t('objectDectionSetting.pick') }}</el-button>
          </div>
        </div>
        

        <!-- 缩放设置 - 更紧凑的布局 -->
        <el-row :gutter="12" style="margin-bottom: 8px;">
          <el-col :span="8">
            <el-form-item :label="t('objectDectionSetting.allowScale')" style="margin-bottom: 0;">
              <el-switch v-model="formData.allowScale" />
            </el-form-item>
          </el-col>
          <el-col :span="8" v-if="formData.allowScale">
            <el-form-item :label="t('objectDectionSetting.minValue')" style="margin-bottom: 0;margin-left: 3px;">
              <el-input-number v-model="formData.scaleMin" :min="0.01" :max="1" :step="0.1" :precision="1" style="width: 100%;" controls-position="right" />
            </el-form-item>
          </el-col>
          <el-col :span="8" v-if="formData.allowScale">
            <el-form-item :label="t('objectDectionSetting.maxValue')" style="margin-bottom: 0;;margin-left: 3px;">
              <el-input-number v-model="formData.scaleMax" :min="1" :max="1000" :step="0.5" :precision="1" style="width: 100%;" controls-position="right" />
            </el-form-item>
          </el-col>
        </el-row>
        
        <!-- 旋转设置 - 更紧凑的布局 -->
        <el-row :gutter="12" style="margin-bottom: 8px;">
          <el-col :span="8">
            <el-form-item :label="t('objectDectionSetting.allowRotation')" style="margin-bottom: 0;">
              <el-switch v-model="formData.allowRotation" />
            </el-form-item>
          </el-col>
          <el-col :span="8" v-if="formData.allowRotation">
            <el-form-item :label="t('objectDectionSetting.minValue')" style="margin-bottom: 0;margin-left: 3px;">
              <el-input-number v-model="formData.rotationMin" :min="0" :max="359" :step="5" style="width: 100%;" controls-position="right" />
            </el-form-item>
          </el-col>
          <el-col :span="8" v-if="formData.allowRotation">
            <el-form-item :label="t('objectDectionSetting.maxValue')" style="margin-bottom: 0;margin-left: 3px;">
              <el-input-number v-model="formData.rotationMax" :min="1" :max="360" :step="5" style="width: 100%;" controls-position="right" />
            </el-form-item>
          </el-col>
        </el-row>
        
        <!-- 颜色和图层设置 -->
        <div class="inline-form-item">
          <span>{{ t('objectDectionSetting.sameColor') }}</span>
          <el-switch v-model="formData.sameColor" />
        </div>
        
        <div class="inline-form-item">
          <span>{{ t('objectDectionSetting.sameLayer') }}</span>
          <el-switch v-model="formData.sameLayer" />
        </div>
        
        <div class="inline-form-item">
          <span>{{ t('objectDectionSetting.detailedLog') }}</span>
          <el-switch v-model="formData.detailedLog" />
        </div>

        <div class="inline-form-item">
          <span>{{ t('objectDectionSetting.sameTextContent') }}</span>
          <el-switch v-model="formData.sameTextContent" />
        </div>
        
        <div class="inline-form-item">
          <span>{{ t('objectDectionSetting.keepLastResult') }}</span>
          <el-switch v-model="formData.keepLastResult" />
        </div>
      </el-form>
    </div>
  </div>
</template>


<style scoped>
.object-detection-setting-form {
  position: absolute;
  top: 0;
  right: 0;
  width: 310px;
  height: 600px;
  background-color: white;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
  z-index: 1000;
  padding: 0;
  border-radius: 8px;
  overflow: hidden;
}

.title-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  cursor: move;
  user-select: none;
  padding: 8px;
  background-color: #f5f7fa;
  border-bottom: 1px solid #e4e7ed;
  width: 100%;
  box-sizing: border-box;
}

.form-container {
  height: 550px;
  overflow-y: auto;
  padding: 15px;
}

/* 缩略图相关样式 */
.thumbnail-container {
  width: 100%;
}

.thumbnail-label {
  font-size: 12px;
  color: #606266;
  margin-bottom: 4px;
  text-align: center;
}

.thumbnail-wrapper {
  width: 100%;
  height: 60px;
  border: 1px dashed #dcdfe6;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #fafafa;
  overflow: hidden;
}

.thumbnail-image {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  border-radius: 2px;
}

.thumbnail-loading {
  font-size: 12px;
  color: #909399;
  text-align: center;
}

.thumbnail-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #c0c4cc;
  font-size: 12px;
}

.thumbnail-placeholder i {
  font-size: 20px;
  margin-bottom: 2px;
}

/* 配置按钮区域样式 */
.config-buttons {
  width: 100%;
}

/* 配置列表样式 */
.config-list-container {
  margin-top: 10px;
  margin-bottom: 10px;
}

.config-list {
  max-height: 200px;
  overflow-y: auto;
  border: 1px solid #ebeef5;
  border-radius: 4px;
  background-color: #fafafa;
}

.config-item {
  padding: 8px 12px;
  border-bottom: 1px solid #ebeef5;
  cursor: pointer;
  transition: background-color 0.2s;
}

.config-item:hover {
  background-color: #ecf5ff;
}

.config-item:last-child {
  border-bottom: none;
}

.config-item-selected {
  background-color: #e6f7ff;
  border-left: 3px solid #409eff;
}

.config-item-content {
  display: flex;
  align-items: center;
  gap: 8px;
}

.config-thumbnail {
  width: 40px;
  height: 30px;
  flex-shrink: 0;
  border: 1px solid #dcdfe6;
  border-radius: 2px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #fff;
  overflow: hidden;
}

.config-thumbnail-image {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.config-thumbnail-placeholder {
  color: #c0c4cc;
  font-size: 14px;
}

.config-info {
  flex: 1;
  min-width: 0;
}

.config-name {
  font-weight: 500;
  font-size: 12px;
  color: #303133;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.config-filename {
  font-size: 10px;
  color: #909399;
  line-height: 1.2;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.config-menu {
  flex-shrink: 0;
}

.config-menu-btn {
  padding: 4px 8px;
  font-size: 18px;
  font-weight: bold;
  color: #606266;
  min-height: 28px;
  min-width: 32px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  transition: all 0.2s;
  background-color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
}

.config-menu-btn:hover {
  background-color: #ecf5ff;
  border-color: #409eff;
  color: #409eff;
  transform: scale(1.05);
}

.config-menu-btn:focus {
  background-color: #ecf5ff;
  border-color: #409eff;
  color: #409eff;
}

/* 下拉菜单项样式 */
:deep(.el-dropdown-menu) {
  padding: 4px 0;
}

:deep(.el-dropdown-menu__item) {
  padding: 8px 16px;
  font-size: 12px;
  line-height: 1.5;
}

:deep(.el-dropdown-menu__item i) {
  margin-right: 6px;
  width: 14px;
}

:deep(.el-dropdown-menu__item.delete-item) {
  color: #f56c6c;
}

:deep(.el-dropdown-menu__item.delete-item:hover) {
  background-color: #fef0f0;
  color: #f56c6c;
}

.config-empty {
  padding: 20px;
  text-align: center;
  color: #909399;
  font-size: 12px;
}

.el-button:hover {
  color: #000 !important;
}

.el-divider {
  margin: 10px 0;
}

/* 确保表单项之间有足够空间 */
:deep(.el-form-item) {
  margin-bottom: 8px;
}

/* 确保所有标签对齐 */
:deep(.el-form-item__label) {
  padding-bottom: 4px;
  line-height: 20px;
  font-size: 12px;
}

/* 使表单标签更小更紧凑 */
:deep(.el-form--label-top .el-form-item__label) {
  padding: 0 0 4px;
}

/* 调整InputNumber控件样式 */
:deep(.el-input-number.is-controls-right .el-input__wrapper) {
  padding-right: 25px;
}

/* 内联表单项样式 */
.inline-form-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
  padding: 4px 0;
}

.inline-form-item span {
  font-size: 12px;
}

/* 滚动条样式 */
.config-list::-webkit-scrollbar {
  width: 4px;
}

.config-list::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 2px;
}

.config-list::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 2px;
}

.config-list::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}

.form-container::-webkit-scrollbar {
  width: 6px;
}

.form-container::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 3px;
}

.form-container::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 3px;
}

.form-container::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}
</style>
