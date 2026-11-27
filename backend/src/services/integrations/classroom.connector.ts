
// modulo de conexion con google classroom para autenticar cuentas obtener cursos y actividades sincronizar tareas y gestionar la autorizacion de acceso a la plataforma

import { OAuth2Client } from "google-auth-library";
import { config } from "../../config/env";
import { ExternalTask, PlatformStatus } from "../../models/task.model";
import { endOfDayInAppTimezone } from "../../utils/dates";
import { ConnectorContext, ConnectorError, ReauthRequiredError, TaskConnector } from "./types";

// permisos de lectura de google classroom para consultar cursos y actividades del estudiante
export const CLASSROOM_SCOPES = [
  "https://www.googleapis.com/auth/classroom.courses.readonly",
  "https://www.googleapis.com/auth/classroom.coursework.me.readonly",
];

// url base de la api de google classroom
const API = "https://classroom.googleapis.com/v1";

// cantidad maxima de paginas que se consultan por solicitud
const MAX_PAGES = 5;

// cantidad de dias anteriores que se tienen en cuenta para importar actividades vencidas
const PAST_WINDOW_DAYS = 14;

// antiguedad maxima permitida para importar tareas que no tienen fecha de entrega
const UNDATED_MAX_AGE_DAYS = 30;

// cantidad maxima de caracteres permitidos en la descripcion de una actividad
const MAX_DESCRIPTION = 2000;

// estructura de los cursos de classroom y propiedades necesarias para identificarlos
interface Course {
  id: string;
  name: string;
  section?: string;
}

// estructura de las actividades de classroom y propiedades necesarias para importar sus datos
interface CourseWork {
  id: string;
  title: string;
  description?: string;
  alternateLink?: string;
  creationTime?: string;
  dueDate?: { year: number; month: number; day: number };
  dueTime?: { hours?: number; minutes?: number };
}

// estructura de las entregas del estudiante y propiedades necesarias para consultar su estado
interface StudentSubmission {
  courseWorkId: string;
  state: string;
}

// funcion para crear el cliente de autenticacion de google y validar la configuracion del servidor
const createClient = (): OAuth2Client => {
  if (!config.google.clientId || !config.google.clientSecret) {
    throw new ConnectorError("La integración con Classroom no está configurada en el servidor");
  }

  return new OAuth2Client({
    clientId: config.google.clientId,
    clientSecret: config.google.clientSecret,
    redirectUri: config.google.redirectUri,
  });
};

// funcion para identificar errores de autorizacion invalidos y determinar si se revoco el acceso
const isInvalidGrant = (err: unknown): boolean => {
  const e = err as { message?: string; response?: { data?: { error?: string } } };

  return e?.response?.data?.error === "invalid_grant" || /invalid_grant/i.test(e?.message ?? "");
};

// funcion para obtener el codigo de estado http de un error generado durante una solicitud
const httpStatus = (err: unknown): number | undefined =>
  (err as { response?: { status?: number } })?.response?.status;

// funcion generica para consultar todos los elementos de un recurso de classroom mediante paginacion
const listAll = async <T>(client: OAuth2Client, path: string, key: string): Promise<T[]> => {
  const items: T[] = [];
  let pageToken: string | undefined;

  for (let page = 0; page < MAX_PAGES; page++) {
    const url = new URL(`${API}${path}`);
    url.searchParams.set("pageSize", "100");

    if (pageToken) {
      url.searchParams.set("pageToken", pageToken);
    }

    const res = await client.request<Record<string, unknown>>({ url: url.toString() });

    items.push(...(((res.data[key] as T[] | undefined) ?? []) as T[]));

    pageToken = res.data.nextPageToken as string | undefined;

    if (!pageToken) break;
  }

  return items;
};

// funcion para convertir la fecha de entrega de classroom al formato de fecha utilizado por la aplicacion
const toDueAt = (cw: CourseWork): { dueAt: Date | null; allDay: boolean } => {
  if (!cw.dueDate) {
    return { dueAt: null, allDay: false };
  }

  const { year, month, day } = cw.dueDate;

  if (!cw.dueTime || (cw.dueTime.hours === undefined && cw.dueTime.minutes === undefined)) {
    return { dueAt: endOfDayInAppTimezone(year, month, day), allDay: true };
  }

  return {
    dueAt: new Date(Date.UTC(year, month - 1, day, cw.dueTime.hours ?? 0, cw.dueTime.minutes ?? 0)),
    allDay: false,
  };
};

// funcion para convertir el estado de entrega de classroom al estado utilizado por la aplicacion
const toPlatformStatus = (state: string | undefined): PlatformStatus => {
  if (state === "TURNED_IN" || state === "RETURNED") return "submitted";
  if (state === undefined) return "unknown";

  return "pending";
};

// conector de google classroom que implementa la autenticacion sincronizacion importacion y desconexion de actividades
export const classroomConnector: TaskConnector & {
  exchangeCode(serverAuthCode: string): Promise<{ refreshToken: string; email: string | null }>;
  revoke(refreshToken: string): Promise<void>;
} = {
  provider: "classroom",
  source: "CLASSROOM",

  // funcion para intercambiar el codigo de autorizacion de la aplicacion por un token de actualizacion
  async exchangeCode(serverAuthCode: string) {
    const client = createClient();
    let tokens;

    try {
      ({ tokens } = await client.getToken(serverAuthCode));
    } catch (err) {
      console.error("[classroom] Error al canjear el código", err);
      throw new ConnectorError("Google rechazó el código de autorización. Intenta conectar de nuevo.");
    }

    if (!tokens.refresh_token) {
      throw new ConnectorError(
        "Google no devolvió un refresh token. En la app, pide acceso offline (offlineAccess: true) y vuelve a conectar.",
      );
    }

    const granted = (tokens.scope ?? "").split(" ");
    const missing = CLASSROOM_SCOPES.filter((s) => !granted.includes(s));

    if (missing.length > 0) {
      throw new ConnectorError("Debes aceptar los permisos de lectura de Classroom para conectar la cuenta");
    }

    let email: string | null = null;

    if (tokens.id_token) {
      try {
        const ticket = await client.verifyIdToken({
          idToken: tokens.id_token,
          audience: config.google.clientId,
        });

        email = ticket.getPayload()?.email ?? null;
      } catch {
        email = null; // el correo es solo informativo
      }
    }

    return { refreshToken: tokens.refresh_token, email };
  },

  // funcion para revocar el acceso de una cuenta de classroom mediante su token de actualizacion
  async revoke(refreshToken: string) {
    try {
      await createClient().revokeToken(refreshToken);
    } catch {
      // si el token ya estaba revocado no es necesario realizar otra accion
    }
  },

  // funcion para obtener los cursos y actividades del estudiante y convertirlos en tareas para la aplicacion
  async fetchTasks(ctx: ConnectorContext): Promise<ExternalTask[]> {
    const client = createClient();
    client.setCredentials({ refresh_token: ctx.secret });

    const now = Date.now();

    try {
      // consulta de los cursos activos en los que esta inscrito el estudiante
      const courses = await listAll<Course>(client, "/courses?studentId=me&courseStates=ACTIVE", "courses");
      const tasks: ExternalTask[] = [];

      // recorrido de los cursos para obtener sus actividades y estados de entrega
      for (const course of courses) {
        const id = encodeURIComponent(course.id);

        const [work, submissions] = await Promise.all([
          listAll<CourseWork>(client, `/courses/${id}/courseWork?courseWorkStates=PUBLISHED`, "courseWork"),
          listAll<StudentSubmission>(
            client,
            `/courses/${id}/courseWork/-/studentSubmissions?userId=me`,
            "studentSubmissions",
          ),
        ]);

        // asociacion de cada actividad con su estado de entrega correspondiente
        const stateByWork = new Map(submissions.map((s) => [s.courseWorkId, s.state]));

        // recorrido de las actividades para validar fechas y preparar los datos que se importaran
        for (const cw of work) {
          const { dueAt, allDay } = toDueAt(cw);

          // exclusion de actividades cuya fecha de entrega supera el periodo de antiguedad permitido
          if (dueAt && dueAt.getTime() < now - PAST_WINDOW_DAYS * 86_400_000) continue;

          // validacion de antiguedad para actividades que no tienen fecha de entrega
          if (!dueAt) {
            const created = cw.creationTime ? new Date(cw.creationTime).getTime() : 0;

            if (created < now - UNDATED_MAX_AGE_DAYS * 86_400_000) continue;
          }

          // conversion de la actividad de classroom a la estructura de tarea externa de la aplicacion
          tasks.push({
            externalId: `${course.id}:${cw.id}`,
            title: cw.title,
            description: cw.description ? cw.description.slice(0, MAX_DESCRIPTION) : null,
            courseName: course.section ? `${course.name} (${course.section})` : course.name,
            url: cw.alternateLink ?? null,
            dueAt,
            allDay,
            platformStatus: toPlatformStatus(stateByWork.get(cw.id)),
          });
        }
      }

      return tasks;
    } catch (err) {
      // identificacion de errores de autorizacion para solicitar que el usuario conecte nuevamente su cuenta
      if (isInvalidGrant(err)) {
        throw new ReauthRequiredError("Google revocó el acceso. Vuelve a conectar Classroom.");
      }

      // identificacion de errores de permisos para informar que no se pudo acceder a classroom
      if (httpStatus(err) === 403) {
        throw new ConnectorError(
          "Google no permitió leer Classroom. Puede que tu universidad bloquee apps externas o falten permisos.",
        );
      }

      throw err;
    }
  },
};
