import { config } from "../config/env";

// configura los formatos de fecha y hora segun la zona horaria de la app
const dateTimeFmt = new Intl.DateTimeFormat("es-CO", {
  timeZone: config.timezone,
  weekday: "long",
  day: "numeric",
  month: "long",
  hour: "numeric",
  minute: "2-digit",
});

const dateFmt = new Intl.DateTimeFormat("es-CO", {
  timeZone: config.timezone,
  weekday: "long",
  day: "numeric",
  month: "long",
});

const relativeFmt = new Intl.RelativeTimeFormat("es", { numeric: "auto" });

// convierte una fecha en texto legible segun tenga hora o no
export const formatDue = (date: Date, allDay = false): string =>
  (allDay ? dateFmt : dateTimeFmt).format(date);

// calcula cuanto falta o cuanto tiempo ha pasado desde una fecha
export const relativeFromNow = (date: Date, now = new Date()): string => {
  const diffMin = Math.round((date.getTime() - now.getTime()) / 60_000);
  const abs = Math.abs(diffMin);

  if (abs < 60) return relativeFmt.format(diffMin, "minute");
  if (abs < 48 * 60) return relativeFmt.format(Math.round(diffMin / 60), "hour");

  return relativeFmt.format(Math.round(diffMin / 1440), "day");
};

// obtiene la diferencia en minutos entre utc y la zona horaria indicada
const timezoneOffsetMinutes = (date: Date, timeZone: string): number => {
  const part = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "longOffset" })
    .formatToParts(date)
    .find((p) => p.type === "timeZoneName")?.value;

  const match = /GMT([+-])(\d{2}):(\d{2})/.exec(part ?? "");
  if (!match) return 0;

  const sign = match[1] === "-" ? -1 : 1;
  return sign * (Number(match[2]) * 60 + Number(match[3]));
};

// convierte una fecha y hora local de la app en una fecha real
export const appDateTime = (year: number, month: number, day: number, hours = 23, minutes = 59): Date => {
  const asUtc = new Date(Date.UTC(year, month - 1, day, hours, minutes, 0));
  const offset = timezoneOffsetMinutes(asUtc, config.timezone);

  return new Date(asUtc.getTime() - offset * 60_000);
};

// obtiene el ultimo minuto del dia segun la zona horaria de la app
export const endOfDayInAppTimezone = (year: number, month: number, day: number): Date =>
  appDateTime(year, month, day, 23, 59);

// convierte una fecha y hora local en un objeto date
export const fromAppDateParts = (date: string, time: string | null): Date => {
  const [y, m, d] = date.split("-").map(Number);
  const [h, min] = time ? time.split(":").map(Number) : [23, 59];

  return appDateTime(y, m, d, h, min);
};

// obtiene las partes de una fecha en la zona horaria de la app
const partsFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: config.timezone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

// convierte una fecha real en una fecha y hora local de la app
export const toAppDateParts = (value: Date): { date: string; time: string } => {
  const p = Object.fromEntries(partsFmt.formatToParts(value).map((x) => [x.type, x.value]));

  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
};
