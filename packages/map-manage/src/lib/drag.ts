import { ref, computed, onMounted, onUnmounted } from 'vue'

export interface DragOptions {
  /**
   * 拖拽触发元素的选择器，如果不提供则整个元素都可以拖拽
   */
  triggerSelector?: string
  /**
   * 初始位置
   */
  initialPosition?: { x: number; y: number }
}

export function useDrag(options: DragOptions = {}) {
  const isDragging = ref(false)
  const startX = ref(0)
  const startY = ref(0)
  const position = ref({ 
    x: options.initialPosition?.x || 0, 
    y: options.initialPosition?.y || 0 
  })

  const handleMouseDown = (e: MouseEvent) => {
    // 如果指定了触发选择器，检查是否从正确的元素开始拖拽
    if (options.triggerSelector) {
      const target = e.target as HTMLElement
      if (!target.closest(options.triggerSelector)) return
    }

    isDragging.value = true
    startX.value = e.clientX
    startY.value = e.clientY
    
    // 阻止默认行为，避免选中文本等
    e.preventDefault()
  }

  const handleMouseMove = (e: MouseEvent) => {
    if (!isDragging.value) return

    const dx = e.clientX - startX.value
    const dy = e.clientY - startY.value

    position.value.x += dx
    position.value.y += dy

    startX.value = e.clientX
    startY.value = e.clientY
  }

  const handleMouseUp = () => {
    isDragging.value = false
  }

  const resetPosition = () => {
    position.value.x = options.initialPosition?.x || 0
    position.value.y = options.initialPosition?.y || 0
  }

  const setPosition = (newPosition: { x: number; y: number }) => {
    position.value.x = newPosition.x
    position.value.y = newPosition.y
  }

  onMounted(() => {
    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)
  })

  onUnmounted(() => {
    window.removeEventListener('mousemove', handleMouseMove)
    window.removeEventListener('mouseup', handleMouseUp)
  })

  return {
    isDragging,
    position,
    handleMouseDown,
    resetPosition,
    setPosition,
    /**
     * 用于绑定到可拖拽元素的样式
     */
    dragStyle: computed(() => ({
      transform: `translate(${position.value.x}px, ${position.value.y}px)`
    }))
  }
}
