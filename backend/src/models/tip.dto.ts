// filtros para el listado de consejos y propiedades que permiten buscar y paginar los resultados

export interface ListTipsFilters {
  tag?: string;
  savedOnly?: boolean;
  search?: string;
  page: number;
  limit: number;
}

// estructura de cada consejo del listado y propiedades que se muestran en la vista general
export interface TipListItemDto {
  id: string;
  title: string;
  summary: string;
  category: string;
  tags: string[];
  readingTimeMin: number;
  isSaved: boolean;
}

// respuesta del listado de consejos y datos necesarios para mostrar los resultados y su cantidad total
export interface ListTipsResponseDto {
  data: TipListItemDto[];
  total: number;
}

// estructura del detalle de un consejo y propiedades necesarias para mostrar su contenido completo
export interface TipDetailDto {
  id: string;
  title: string;
  content: string;
  author: string;
  tags: string[];
  resources: string[];
  isSaved: boolean;
  createdAt: string;
}

// estructura de las etiquetas y propiedades necesarias para identificar cada etiqueta y su cantidad de usos
export interface TipTagDto {
  name: string;
  count: number;
}

// respuesta del listado de etiquetas y datos necesarios para mostrar todas las etiquetas disponibles
export interface ListTipTagsResponseDto {
  tags: TipTagDto[];
}

// respuesta de la operacion de guardar o eliminar un consejo de favoritos y estado actualizado de la accion
export interface SaveTipResponseDto {
  message: string;
  tipId: string;
  isSaved: boolean;
}
