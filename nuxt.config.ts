import tailwindcss from '@tailwindcss/vite'

/// <reference path="./types/nuxt-modules.d.ts" />

const themeInitScript = `(function(){try{var k='silvester-theme';var s=localStorage.getItem(k);var d=s==='dark'||(s!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d)}catch(e){}})()`

const optimizeDepsInclude = [
  '@lucide/vue',
  '@vueuse/core',
  'canvas-confetti',
  'class-variance-authority',
  'clsx',
  'cn',
  'reka-ui',
  'tailwind-merge',
  'vue-sonner',
]

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  css: ['~/assets/css/tailwind.css'],

  modules: [
    '@nuxt/eslint',
    'nuxt-security',
    'shadcn-nuxt',
  ],

  shadcn: {
    prefix: '',
    componentDir: '@/components/ui',
  },

  components: [
    {
      path: '~/components/layout',
      pathPrefix: false,
    },
    {
      path: '~/components/essen',
      pathPrefix: false,
    },
  ],

  runtimeConfig: {
    databaseUrl: '',
    sessionSecretPepper: '',
    signupUntil: '',
    public: {
      appUrl: 'http://localhost:3020',
    },
  },

  security: {
    nonce: true,
    rateLimiter: false,
    requestSizeLimiter: {
      maxRequestSizeInBytes: 65536,
      maxUploadFileRequestInBytes: 65536,
    },
    headers: {
      crossOriginEmbedderPolicy: 'unsafe-none',
      contentSecurityPolicy: {
        'upgrade-insecure-requests': false,
      },
      xFrameOptions: 'DENY',
      referrerPolicy: 'no-referrer',
    },
  },

  routeRules: {
    '/**': {
      headers: {
        'X-Robots-Tag': 'noindex, nofollow',
      },
    },
  },

  app: {
    head: {
      htmlAttrs: { lang: 'de' },
      title: 'Silvester-Planer',
      titleTemplate: '%s · Silvester-Planer',
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'icon', type: 'image/png', href: '/icon-32.png', sizes: '32x32' },
        { rel: 'icon', href: '/favicon.ico', sizes: '16x16 32x32 48x48' },
        { rel: 'apple-touch-icon', href: '/icon-180.png', sizes: '180x180' },
      ],
      meta: [
        { name: 'referrer', content: 'no-referrer' },
        { name: 'robots', content: 'noindex, nofollow' },
      ],
      script: [
        {
          key: 'theme-init',
          innerHTML: themeInitScript,
          type: 'text/javascript',
        },
      ],
    },
  },

  devServer: {
    host: '0.0.0.0',
    port: Number(process.env.NUXT_PORT || 3020),
  },

  vite: {
    plugins: [tailwindcss()],
    optimizeDeps: {
      include: optimizeDepsInclude,
    },
    server: {
      watch: {
        usePolling: process.env.CHOKIDAR_USEPOLLING === 'true',
      },
    },
  },

  hooks: {
    'vite:extendConfig': (config) => {
      if (config.server && typeof config.server.hmr === 'object') {
        config.server.hmr.clientPort = Number(process.env.DEV_APP_PORT || process.env.NUXT_PORT || 3020)
      }
    },
  },
})
