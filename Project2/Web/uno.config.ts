import { defineConfig, presetWind3 } from 'unocss'

// UnoCSS 配置：采用 Wind3 预设（Tailwind/Windi 风格的原子类）。
// 在 TSX 中直接写 class="flex items-center" 这类原子类即可，无需引入完整 Tailwind。
export default defineConfig({
  presets: [presetWind3()],
})
