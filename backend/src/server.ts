import { app } from "./app";
import { config } from "./config/env";
import { startJobs } from "./jobs";
import { tipService } from "./services/tip.service";

// punto de entrada principal del servidor
// sirve para inicializar los servicios necesarios cargar el catalogo de consejos y poner en marcha la api

const main = async (): Promise<void> => {
  // verifica y carga el catalogo de consejos si la coleccion esta vacia
  await tipService.ensureCatalog();

  // inicia el servidor en el puerto definido en la configuracion
  app.listen(config.port, () => {
    console.log(`NotiU API escuchando en http://localhost:${config.port}`);

    // inicia los procesos automaticos programados de la aplicacion
    startJobs();
  });
};

// ejecuta la funcion principal y captura posibles errores durante el inicio
main().catch((err) => {
  console.error("No se pudo iniciar el servidor", err);

  // finaliza el proceso si el servidor no puede iniciarse correctamente
  process.exit(1);
});