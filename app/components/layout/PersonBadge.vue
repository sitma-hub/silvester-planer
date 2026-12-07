<script setup lang="ts">
withDefaults(defineProps<{
  emoji: string
  name?: string
  small?: boolean
}>(), {
  name: '',
  small: false,
})
</script>

<template>
  <span class="inline-flex min-w-0 items-center gap-2">
    <Avatar :class="small ? 'size-6' : 'size-8'">
      <AvatarFallback class="bg-muted text-base">
        {{ emoji }}
      </AvatarFallback>
    </Avatar>
    <span v-if="name" class="truncate">{{ name }}</span>
  </span>
</template>
