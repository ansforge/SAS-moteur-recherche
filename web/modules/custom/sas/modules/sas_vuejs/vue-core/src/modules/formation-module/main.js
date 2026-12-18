import { createApp } from 'vue';
import { createPinia } from 'pinia';

import Vue3Sanitize from 'vue-3-sanitize';
import { sanitizeUrl } from '@braintree/sanitize-url';
import sanitizeOptions from '@/const/sanitizeOptions';
import App from './App.vue';

const pinia = createPinia();

const vueApp = createApp(App);
vueApp.config.globalProperties.$sanitizeUrl = sanitizeUrl;
vueApp
  .use(Vue3Sanitize, sanitizeOptions)
  .use(pinia)
  .mount('#sas-formation-content-wrapper');
