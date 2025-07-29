import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'url'

export default defineConfig(({ command, mode }) => {
  // Load env file based on `mode` in the current working directory.
  const env = loadEnv(mode, process.cwd(), '')
  
  // Determine if we're building the simple version
  const isSimple = mode === 'simple'
  const isDev = command === 'serve'
  
  // Environment variables
  const { 
    VITE_APP_API_URL,
    VITE_DEV_SERVER_HOST,
    VITE_DEV_SERVER_PORT,
    VITE_BUILD_OUT_DIR
  } = env
  
  return {
    base: isSimple ? '/nakdan/simple/' : '/nakdan/pro/',
    define: {
      __APP_VERSION__: JSON.stringify(process.env.npm_package_version),
      __IS_SIMPLE__: JSON.stringify(isSimple),
      __IS_DEV__: JSON.stringify(isDev)
    },
    plugins: [vue()],
    server: {
      host: VITE_DEV_SERVER_HOST || 'localhost',
      port: parseInt(VITE_DEV_SERVER_PORT || '5173'),
      open: !process.env.CI,
      cors: true,
      strictPort: true,
      proxy: {
        '/api': {
          target: VITE_APP_API_URL,
          changeOrigin: true,
          secure: false,
          rewrite: (path) => path.replace(/^\/api/, ''),
          configure: (proxy, _options) => {
            proxy.on('error', (err, _req, _res) => {
              console.log('proxy error', err);
            });
            proxy.on('proxyReq', (proxyReq, req, _res) => {
              console.log('Sending Request to the Target:', req.method, req.url);
            });
            proxy.on('proxyRes', (proxyRes, req, _res) => {
              console.log('Received Response from the Target:', proxyRes.statusCode, req.url);
            });
          }
        }
      },
    },
    preview: {
      host: '0.0.0.0',
      port: 4173,
      open: !process.env.CI
    },
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
        'shared': fileURLToPath(new URL('../shared', import.meta.url))
      }
    },
    optimizeDeps: {
      include: ['vue', 'vue-router', 'vuex', 'axios']
    },
    build: {
      outDir: isSimple ? `${VITE_BUILD_OUT_DIR}/simple` : `${VITE_BUILD_OUT_DIR}/pro`,
      emptyOutDir: true,
      rollupOptions: {
        input: fileURLToPath(new URL('./index.html', import.meta.url)),
        output: {
          manualChunks: {
            vue: ['vue', 'vue-router', 'vuex'],
            vendor: ['axios']
          }
        }
      }
    }
  }
})
