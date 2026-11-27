
// configuracion de colores de notiu
// centraliza la paleta de colores utilizada en los diferentes componentes de la aplicacion

export const colors = {
  // colores principales de la identidad visual
  // definen los tonos principales de la marca notiu

  primary: "#AA0330",
  primaryDark: "#800427",
  primaryDeep: "#4E021A",

  // colores de fondos y superficies
  // establecen los tonos utilizados en fondos generales y contenedores

  background: "#10060A",
  surface: "#2B1115",
  surfaceDark: "#260A13",

  // colores de textos
  // definen los tonos para textos principales, secundarios y blancos

  text: "#E9DDD3",
  textSecondary: "#9C484F",
  white: "#FFFFFF",

  // colores de estados
  // identifican visualmente los estados de exito, advertencia y error

  success: "#4CAF50",
  warning: "#E6A23C",
  danger: "#D94A55",

  // colores de bordes y elementos secundarios
  // permiten diferenciar tarjetas, bordes y textos con menor protagonismo

  border: "#572033",
  muted: "#C9B8B1",
  soft: "#80666C",
};

// colores de urgencia de las entregas
// identifican el nivel de urgencia de las tareas segun el tiempo restante

export const urgencyColors = {
  alta: "#EE6520", // vence en menos de 24 h
  media: "#EEE620", // vence en menos de 72 h
  baja: "#20EEDB", // falta mas tiempo
  sinFecha: "#BF20EE",
  vencida: "#D94A55", // ya paso la fecha
};

// configuracion de espaciados
// establece las distancias estandar entre los elementos de la interfaz

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

// configuracion de bordes redondeados
// define los radios utilizados en tarjetas, botones y elementos circulares

export const borderRadius = {
  sm: 8,
  md: 14,
  lg: 20,
  round: 999,
};
