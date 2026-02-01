<template>
  <button
    :class="[
      'inline-flex items-center justify-center px-4 py-2 rounded-md text-sm font-medium transition-colors',
      variantClasses,
      sizeClasses,
      { 'disabled:opacity-50 disabled:cursor-not-allowed': disabled }
    ]"
    :disabled="disabled"
    @click="$emit('click')"
  >
    <slot></slot>
  </button>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  variant: {
    type: String,
    default: 'primary',
    validator: (value) => ['primary', 'secondary', 'outline', 'ghost'].includes(value)
  },
  size: {
    type: String,
    default: 'medium',
    validator: (value) => ['small', 'medium', 'large'].includes(value)
  },
  disabled: {
    type: Boolean,
    default: false
  }
})

defineEmits(['click'])

// 变体样式
const variantClasses = computed(() => {
  switch (props.variant) {
    case 'primary':
      return 'bg-white text-black hover:bg-zinc-200'
    case 'secondary':
      return 'bg-indigo-600 text-white hover:bg-indigo-700'
    case 'outline':
      return 'border border-white/5 text-zinc-400 hover:bg-white/10 hover:text-white'
    case 'ghost':
      return 'text-zinc-400 hover:bg-white/10 hover:text-white'
    default:
      return 'bg-white text-black hover:bg-zinc-200'
  }
})

// 尺寸样式
const sizeClasses = computed(() => {
  switch (props.size) {
    case 'small':
      return 'px-3 py-1 text-xs'
    case 'medium':
      return 'px-4 py-2 text-sm'
    case 'large':
      return 'px-6 py-3 text-base'
    default:
      return 'px-4 py-2 text-sm'
  }
})
</script>