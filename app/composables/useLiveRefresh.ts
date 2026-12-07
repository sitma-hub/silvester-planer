import { useDocumentVisibility, useIntervalFn } from '@vueuse/core'

export function useLiveRefresh(load: () => Promise<void> | void) {
  const visibility = useDocumentVisibility()

  async function refresh() {
    if (visibility.value === 'visible') await load()
  }

  const { pause, resume } = useIntervalFn(() => {
    void refresh()
  }, 20_000, { immediate: false })

  onMounted(() => {
    void refresh()
    resume()
  })

  watch(visibility, (state) => {
    if (state === 'visible') {
      void refresh()
      resume()
    }
    else {
      pause()
    }
  })
}
