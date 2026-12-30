import { createApp } from './create-app.js';
import { readSettings } from './settings.js';

const app = await createApp();
app.enableShutdownHooks();
await app.listen(readSettings().PORT);
