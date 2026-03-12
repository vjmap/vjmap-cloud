<template>
  <div class="ai-button-container">
    <div class="ai-button-wrapper">
      <el-button 
        class="ai-button" 
        circle
        type="primary"
        size="large"
        @click="handleClick">
        <svg 
          class="ai-robot-icon" 
          viewBox="0 0 24 24" 
          width="24" 
          height="24" 
          fill="none" 
          stroke="currentColor">
          <!-- 头部 - 更圆滑的设计 -->
          <path 
            d="M7 8C7 5.23858 9.23858 3 12 3C14.7614 3 17 5.23858 17 8V10C17 10.5523 16.5523 11 16 11H8C7.44772 11 7 10.5523 7 10V8Z" 
            class="robot-head" />
          
          <!-- 智能光环 -->
          <path 
            d="M6 7C6 3.68629 8.68629 1 12 1C15.3137 1 18 3.68629 18 7" 
            class="robot-halo"
            stroke-dasharray="30"
            stroke-dashoffset="0" />
          
          <!-- AI芯片纹路 -->
          <path 
            d="M9 6H10M14 6H15M9 8H15" 
            class="robot-circuit" />
          
          <!-- 眼睛 - 更科技感的设计 -->
          <path d="M10 7.5L11 7.5" class="robot-eye left" />
          <path d="M13 7.5L14 7.5" class="robot-eye right" />
          
          <!-- 对话框主体 -->
          <path 
            d="M5 14C5 12.8954 5.89543 12 7 12H17C18.1046 12 19 12.8954 19 14V18C19 19.1046 18.1046 20 17 20H7C5.89543 20 5 19.1046 5 18V14Z" 
            class="robot-body" />
          
          <!-- 对话波纹 -->
          <path 
            d="M9 15.5H15M9 17.5H13" 
            class="chat-waves"
            stroke-linecap="round" />
          
          <!-- 数据流动效果 -->
          <path 
            d="M7 16L8 16M16 16L17 16" 
            class="data-flow"
            stroke-linecap="round" />
        </svg>
      </el-button>
      <div class="ai-pulse-ring"></div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ElButton } from 'element-plus'

const emit = defineEmits<{
  (e: 'click'): void
}>()

const handleClick = () => {
  emit('click')
}

</script>

<style>
.ai-button-container {
  position: fixed;
  bottom: 40px;
  right: 260px;
  z-index: 1000;
  pointer-events: auto !important;
}

.ai-button-wrapper {
  position: relative;
  width: 56px;
  height: 56px;
}

.ai-button {
  position: relative;
  width: 56px !important;
  height: 56px !important;
  background: linear-gradient(135deg, #00c6ff, #0072ff) !important;
  border: none !important;
  box-shadow: 0 0 20px rgba(0, 198, 255, 0.5);
  overflow: hidden;
  pointer-events: auto !important;
  cursor: pointer !important;
}

.ai-robot-icon {
  width: 32px;
  height: 32px;
  stroke-width: 1.5;
}

/* 基础样式 */
.robot-head,
.robot-body {
  stroke: currentColor;
  fill: none;
  stroke-width: 1.5;
}

/* 智能光环效果 */
.robot-halo {
  stroke: currentColor;
  stroke-width: 1;
  opacity: 0.6;
}

/* AI芯片纹路 */
.robot-circuit {
  stroke: currentColor;
  stroke-width: 1;
  opacity: 0.8;
}

/* 科技感眼睛 */
.robot-eye {
  stroke: currentColor;
  stroke-width: 2;
}

/* 对话波纹 */
.chat-waves {
  stroke: currentColor;
  stroke-width: 1.5;
  opacity: 0.8;
}

/* 数据流动 - 静态隐藏 */
.data-flow {
  stroke: currentColor;
  stroke-width: 1;
  opacity: 0;
}

/* 脉冲环 - 静态隐藏 */
.ai-pulse-ring {
  display: none;
}
</style> 