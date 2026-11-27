
// modulo de registro de conectores para centralizar y administrar las integraciones disponibles con plataformas educativas externas como moodle y classroom

import { IntegrationProvider } from "../../models/integration.model";
import { classroomConnector } from "./classroom.connector";
import { moodleIcalConnector } from "./moodle-ical.connector";
import { TaskConnector } from "./types";

// registro de los conectores disponibles para identificar cada plataforma mediante su proveedor
export const connectors: Record<IntegrationProvider, TaskConnector> = {
  moodle: moodleIcalConnector,
  classroom: classroomConnector,
};
