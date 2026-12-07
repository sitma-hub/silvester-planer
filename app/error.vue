<script setup lang="ts">
const error = useError()
const isNotFound = computed(() => (error.value?.statusCode ?? 404) === 404)

function home() {
  clearError({ redirect: '/' })
}
</script>

<template>
  <div class="flex min-h-screen items-center justify-center px-4">
    <div class="max-w-md text-center">
      <p class="font-mono-label text-primary">
        {{ error?.statusCode ?? 404 }}
      </p>
      <h1 class="mt-3 font-heading text-3xl">
        {{ isNotFound ? 'Seite fehlt' : 'Etwas ist schiefgelaufen' }}
      </h1>
      <Button class="mt-6" @click="home">
        Zur Übersicht
      </Button>
    </div>
  </div>
</template>
