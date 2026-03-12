import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve} from "path";
import { createSvgIconsPlugin } from 'vite-plugin-svg-icons'
function pathResolve(dir: string) {
  return resolve(process.cwd(), '.', dir);
}
// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    vue(),
     // https://github.com/anncwb/vite-plugin-svg-icons
    createSvgIconsPlugin({
      // 指定需要缓存的图标文件夹
      iconDirs: [pathResolve('./src') + '/icons'],
      // 指定symbolId格式
      symbolId: 'icon-[dir]-[name]'
    })
  ],
  base: './',
  resolve: {
    alias: [
      {
        find: "~/",
        replacement: pathResolve('./src') + '/',
      },
      {
        find: /##\//,
        replacement: '@vjmap-vue3/core/src/',
      },
    ],
    
  }
})
