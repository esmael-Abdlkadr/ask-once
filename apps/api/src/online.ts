import { createApp } from './create-app.js';

const app = await createApp();
await app.init();

export default app.getHttpAdapter().getInstance();
