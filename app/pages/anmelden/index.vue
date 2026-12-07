<script setup lang="ts">
definePageMeta({ layout: 'auth' })
useHead({ title: 'Anmelden' })
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle class="font-heading text-2xl font-normal">
        Anmelden
      </CardTitle>
      <CardDescription>
        Öffne deinen persönlichen Link. Verloren? Frag die Orga nach einem neuen.
      </CardDescription>
    </CardHeader>
    <CardContent class="space-y-3 text-sm">
      <p>
        Hast du einen Einladungscode? Dann kannst du dich hier anmelden:
      </p>
      <Button as-child class="w-full">
        <NuxtLink to="/einladung">
          Zur Einladung
        </NuxtLink>
      </Button>
    </CardContent>
  </Card>
</template>
