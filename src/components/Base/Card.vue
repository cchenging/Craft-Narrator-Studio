<template>
  <div
    :class="[
      'bg-zinc-900 rounded-lg shadow-md overflow-hidden',
      { 'border border-white/5': border }
    ]"
  >
    <!-- 卡片头部 -->
    <div v-if="$slots.header" class="px-6 py-4 border-b border-white/5">
      <slot name="header"></slot>
    </div>
    
    <!-- 卡片内容 -->
    <div class="px-6 py-4">
      <slot></slot>
    </div>
    
    <!-- 卡片底部 -->
    <div v-if="$slots.footer" class="px-6 py-4 border-t border-white/5 bg-zinc-900">
      <slot name="footer"></slot>
    </div>
  </div>
</template>

<script setup>
defineProps({
  border: {
    type: Boolean,
    default: false
  }
})
</script>