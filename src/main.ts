import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { CONFIGURACION, cargarConfiguracion } from './app/core/configuracion';

cargarConfiguracion()
  .then((configuracion) =>
    bootstrapApplication(App, {
      ...appConfig,
      providers: [...appConfig.providers, { provide: CONFIGURACION, useValue: configuracion }],
    }),
  )
  .catch((error) => console.error(error));
