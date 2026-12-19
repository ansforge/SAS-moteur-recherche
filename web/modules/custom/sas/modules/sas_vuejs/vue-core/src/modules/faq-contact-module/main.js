import { createApp } from 'vue';
import { createPinia } from 'pinia';

import Vue3Sanitize from 'vue-3-sanitize';

import sanitizeOptions from '@/const/sanitizeOptions';
import App from './App.vue';

const vueApp = createApp(App);
const pinia = createPinia();

vueApp
  .use(pinia)
  .use(Vue3Sanitize, sanitizeOptions)
  .mount('#sas-reorientation-wrapper');
