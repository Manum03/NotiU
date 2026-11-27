// estructura de los consejos y propiedades necesarias para almacenar la informacion del catalogo compartido

export interface Tip {
  id: string;
  title: string;
  summary: string;
  content: string;
  category: string;
  author: string;
  tags: string[];
  readingTimeMin: number;
  resources: string[];
  createdAt: Date;
}

// relacion entre usuarios y consejos guardados en favoritos y datos necesarios para identificar cuando se guardaron
export interface SavedTip {
  userId: string;
  tipId: string;
  savedAt: Date;
}
