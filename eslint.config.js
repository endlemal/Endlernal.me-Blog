import antfu from '@antfu/eslint-config'

export default antfu({
  vue: true,
  ignores: [
    'dist/**',
    'public/slides/**',
    'src/assets/**',
    'pnpm-lock.yaml',
  ],
})
