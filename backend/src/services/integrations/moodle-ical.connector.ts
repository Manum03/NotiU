
// modulo de conexion con moodle mediante calendarios ical para validar enlaces descargar eventos procesar actividades y convertirlas en tareas dentro de la plataforma

import ical, { ParameterValue, VEvent } from "node-ical";
import { ExternalTask } from "../../models/task.model";
import { endOfDayInAppTimezone } from "../../utils/dates";
import { assertPublicUrl } from "../../utils/url-safety";
import { ConnectorContext, ConnectorError, ReauthRequiredError, TaskConnector } from "./types";

// tiempo maximo permitido para descargar el calendario de moodle en milisegundos
const FETCH_TIMEOUT_MS = 15_000;

// cantidad maxima de datos permitidos durante la descarga del calendario en bytes
const MAX_BYTES = 5 * 1024 * 1024;

// cantidad de dias anteriores que se tienen en cuenta para importar actividades vencidas
const PAST_WINDOW_DAYS = 14;

// cantidad maxima de caracteres permitidos en la descripcion de una actividad
const MAX_DESCRIPTION = 2000;

// expresion regular para eliminar los sufijos que moodle agrega a los eventos de entrega y conservar el nombre original de la actividad
const DUE_SUFFIX = /\s+(is due|closes|due|vence|se cierra|cierra|debe entregarse|fecha de entrega)$/i;

// expresion regular para identificar y excluir los eventos relacionados con la apertura de actividades
const OPENS_SUFFIX = /\s+(opens|se abre|abre|apertura)$/i;

// funcion para convertir los valores de los parametros de ical en cadenas de texto
const text = (value: ParameterValue | undefined): string => {
  if (value === undefined || value === null) return "";
  if (typeof value === "string") return value;

  return String((value as { val?: unknown }).val ?? "");
};

// funcion para validar y normalizar el enlace del calendario de moodle y permitir direcciones con protocolo webcal
export const normalizeIcalUrl = (raw: string): URL => {
  let value = raw.trim();

  if (value.toLowerCase().startsWith("webcal://")) {
    value = `https://${value.slice("webcal://".length)}`;
  }

  let url: URL;

  try {
    url = new URL(value);
  } catch {
    throw new ConnectorError("El enlace del calendario no es una URL válida");
  }

  return url;
};

// funcion para descargar el calendario de moodle y validar la seguridad disponibilidad y tamaño de la respuesta
const download = async (url: URL): Promise<string> => {
  try {
    await assertPublicUrl(url);
  } catch (err) {
    throw new ConnectorError((err as Error).message);
  }

  let res: Response;

  try {
    res = await fetch(url, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: { Accept: "text/calendar, */*" },
      redirect: "follow",
    });
  } catch {
    throw new ConnectorError("No se pudo descargar el calendario de Moodle (tiempo de espera o red)");
  }

  // validacion de errores de autenticacion para identificar enlaces vencidos o revocados
  if (res.status === 401 || res.status === 403 || res.status === 404) {
    throw new ReauthRequiredError("El enlace del calendario ya no es válido. Genera uno nuevo en Moodle.");
  }

  // validacion de la respuesta del servidor para identificar errores durante la descarga
  if (!res.ok) {
    throw new ConnectorError(`Moodle respondió con error ${res.status}`);
  }

  // validacion del tamaño del calendario antes de procesar su contenido
  const declared = Number(res.headers.get("content-length") ?? 0);

  if (declared > MAX_BYTES) {
    throw new ConnectorError("El calendario es demasiado grande");
  }

  const body = await res.text();

  if (body.length > MAX_BYTES) {
    throw new ConnectorError("El calendario es demasiado grande");
  }

  // validacion del formato de la respuesta para comprobar que se haya recibido un calendario ical valido
  if (!body.includes("BEGIN:VCALENDAR")) {
    throw new ConnectorError(
      "El enlace no devolvió un calendario. Copia el enlace que aparece después de pulsar 'Obtener URL del calendario'.",
    );
  }

  return body;
};

// funcion para convertir un evento de moodle en una tarea externa y validar su titulo fecha descripcion y estado
const toExternalTask = (event: VEvent, now: Date): ExternalTask | null => {
  const rawTitle = text(event.summary).trim();

  // exclusion de eventos sin titulo de actividades canceladas y de eventos relacionados con aperturas
  if (!rawTitle || OPENS_SUFFIX.test(rawTitle)) return null;
  if (event.status === "CANCELLED") return null;

  // conversion de la fecha de inicio del evento y deteccion de actividades de dia completo
  const start = event.start ? new Date(event.start) : null;
  const allDay = event.datetype === "date";

  // conversion de eventos de dia completo a la hora final del dia en la zona horaria de la aplicacion
  const dueAt =
    start && allDay
      ? endOfDayInAppTimezone(start.getFullYear(), start.getMonth() + 1, start.getDate())
      : start;

  // exclusion de actividades cuya fecha de entrega supera el periodo de antiguedad permitido
  if (dueAt && dueAt.getTime() < now.getTime() - PAST_WINDOW_DAYS * 86_400_000) {
    return null;
  }

  const description = text(event.description).trim();

  // conversion del evento de moodle a la estructura de tarea externa utilizada por la aplicacion
  return {
    externalId: event.uid,
    title: rawTitle.replace(DUE_SUFFIX, "").trim() || rawTitle,
    description: description ? description.slice(0, MAX_DESCRIPTION) : null,
    courseName: event.categories?.[0]?.trim() || null,
    url: typeof event.url === "string" && event.url ? event.url : null,
    dueAt,
    allDay,
    platformStatus: "unknown",
  };
};

// funcion para interpretar el contenido de un calendario ical y convertir sus eventos validos en tareas externas
export const parseMoodleIcs = (body: string, now = new Date()): ExternalTask[] => {
  const calendar = ical.sync.parseICS(body);
  const tasks: ExternalTask[] = [];

  // recorrido de los componentes del calendario para identificar y procesar los eventos de tipo vevent
  for (const component of Object.values(calendar)) {
    if (!component || (component as { type?: string }).type !== "VEVENT") continue;

    const task = toExternalTask(component as VEvent, now);

    if (task) {
      tasks.push(task);
    }
  }

  return tasks;
};

// conector de moodle que implementa la descarga del calendario y la importacion de actividades como tareas de la aplicacion
export const moodleIcalConnector: TaskConnector = {
  provider: "moodle",
  source: "MOODLE",

  // funcion para obtener las tareas externas mediante el enlace privado del calendario de moodle
  async fetchTasks(ctx: ConnectorContext): Promise<ExternalTask[]> {
    const body = await download(normalizeIcalUrl(ctx.secret));

    return parseMoodleIcs(body);
  },
};
