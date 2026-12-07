<script setup lang="ts">
import { toast } from 'vue-sonner'
import { api } from '~/lib/api'
import { errorText } from '~/lib/errors'

definePageMeta({ layout: 'auth' })
useHead({ title: 'Anmelden' })

const status = ref<'pending' | 'error'>('pending')

onMounted(async () => {
  const token = decodeURIComponent(window.location.hash.replace(/^#/, ''))
  history.replaceState(null, '', `${window.location.pathname}${window.location.search}`)
  if (!token) {
    status.value = 'error'
    return
  }
  try {
    const result = await api('/api/auth/access', {
      method: 'POST',
      body: { token },
    })
    useAuthUser().value = result.user
    useAuthLoaded().value = true
    await navigateTo('/')
  }
  catch (error) {
    status.value = 'error'
    toast.error(errorText(error, 'Link ungültig'))
  }
})
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle class="font-heading text-2xl font-normal">
        Anmelden
      </CardTitle>
    </CardHeader>
    <CardContent>
      <p v-if="status === 'pending'" class="text-sm text-muted-foreground">
        Link wird geprüft…
      </p>
      <div v-else class="space-y-3 text-sm">
        <p>Dieser Link ist ungültig oder abgelaufen.</p>
        <Button as-child>
          <NuxtLink to="/anmelden">
            Zurück
          </NuxtLink>
        </Button>
      </div>
    </CardContent>
  </Card>
</template>
