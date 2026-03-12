import { createApp } from 'vue'
import App from './App.vue'
import { extendRootApp } from './rootApp';

const app = createApp(App)
extendRootApp(app);
app.mount('#app');
