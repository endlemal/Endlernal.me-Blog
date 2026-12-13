import antfu from '@antfu/eslint-config'

export default antfu({
  vue: true,
  ignores: ['dist/**', 'src/assets/**', 'pnpm-lock.yaml'],
})
