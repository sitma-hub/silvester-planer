export async function celebrate() {
  if (import.meta.server) return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const confetti = (await import('canvas-confetti')).default
  await confetti({ particleCount: 90, spread: 70, origin: { y: 0.75 } })
}
