import { createApp } from './app.js';

const PORT = Number(process.env.PORT ?? 4000);
const { app, ffdModule } = createApp();

ffdModule.cronService.startSchedule();

const server = app.listen(PORT, () => {
  console.log(`First Fifteen Days API listening on http://localhost:${PORT}`);
});

process.on('SIGTERM', () => {
  ffdModule.cronService.stopSchedule();
  server.close();
});
