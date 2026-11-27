
// utilidades de normalizacion de texto para comparar y buscar cadenas sin depender de mayusculas, espacios o acentos
// permite realizar comparaciones y busquedas de texto de forma consistente en la aplicacion

// elimina los espacios de los extremos y convierte el texto a minusculas para facilitar las comparaciones
export const normalize = (text: string): string =>
  text.trim().toLowerCase();

// elimina los acentos, convierte el texto a minusculas y quita los espacios de los extremos para facilitar las busquedas
export const fold = (text: string): string =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
