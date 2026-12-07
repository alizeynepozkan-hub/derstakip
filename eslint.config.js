// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    // supabase/functions: Supabase sunucusunda Deno ile çalışan kod (uygulamanın parçası değil).
    ignores: ['dist/*', 'supabase/functions/**'],
  },
]);
