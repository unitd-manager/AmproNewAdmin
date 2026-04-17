import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import svgr from 'vite-plugin-svgr'

// https://vitejs.dev/config/
export default defineConfig({
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/setupTests.js'],
    css: false,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
    },
  },
  define: {
    global: 'globalThis',
  },
  base: './',
  plugins: [svgr(), react({ include: /\.(jsx|js|tsx|ts)$/ })],
  css: {
    preprocessorOptions: {
      scss: {
        quietDeps: true,
        silenceDeprecations: [
          'legacy-js-api',
          'import',
          'global-builtin',
          'color-functions',
          'if-function',
        ],
      },
    },
  },
  esbuild: {
    loader: 'jsx',
    include: /src\/.*\.[jt]sx?$/,
    exclude: [],
  },
  optimizeDeps: {
    include: ['draft-js', 'react-draft-wysiwyg', 'draftjs-to-html', 'html-to-draftjs', 'immutable'],
    esbuildOptions: {
      loader: {
        '.js': 'jsx',
      },
    },
  },
  build: {
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      onwarn(warning, warn) {
        // Suppress eval warning from lottie-web (third-party library)
        if (warning.code === 'EVAL' && warning.id && warning.id.includes('lottie')) return;
        warn(warning);
      },
      output: {
        manualChunks(id) {
          // React core
          if (id.includes('node_modules/react-dom') || id.includes('node_modules/react/') || id.includes('node_modules/scheduler/') || id.includes('node_modules/react-router')) {
            return 'vendor-react';
          }
          // PDF & canvas generation
          if (id.includes('node_modules/jspdf') || id.includes('node_modules/html2canvas') || id.includes('jspdf-autotable') || id.includes('pdfmake') || id.includes('vfs_fonts')) {
            return 'vendor-pdf';
          }
          // Excel
          if (id.includes('node_modules/xlsx')) {
            return 'vendor-xlsx';
          }
          // Charts
          if (id.includes('node_modules/apexcharts') || id.includes('node_modules/react-apexcharts')) {
            return 'vendor-charts';
          }
          // Rich text editor (keep immutable in same chunk as draft-js to avoid init order issues)
          if (id.includes('node_modules/react-draft-wysiwyg') || id.includes('node_modules/draft-js') || id.includes('node_modules/draftjs') || id.includes('node_modules/immutable') || id.includes('node_modules/html-to-draftjs')) {
            return 'vendor-editor';
          }
          // Lottie animations
          if (id.includes('node_modules/lottie-web') || id.includes('node_modules/@lottiefiles')) {
            return 'vendor-lottie';
          }
          // Select component
          if (id.includes('node_modules/react-select')) {
            return 'vendor-select';
          }
          // QR code
          if (id.includes('node_modules/qrcode') || id.includes('node_modules/jsqr')) {
            return 'vendor-qr';
          }
          // DataTables / jQuery
          if (id.includes('node_modules/datatables') || id.includes('node_modules/jquery')) {
            return 'vendor-datatables';
          }
          // Sweetalert2
          if (id.includes('node_modules/sweetalert2')) {
            return 'vendor-sweetalert';
          }
          // Moment
          if (id.includes('node_modules/moment')) {
            return 'vendor-moment';
          }
          // Remaining node_modules into a shared vendor chunk
          if (id.includes('node_modules')) {
            return 'vendor-misc';
          }
        },
      },
    },
  },
})
