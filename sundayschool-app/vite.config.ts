import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  // Published at https://jaredaller.com/sundayschool/
  base: '/sundayschool/',
  plugins: [react()],
  test: {
    environment: 'node',
  },
})
