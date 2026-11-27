
// firestore falsa en memoria para pruebas
// implementa las operaciones basicas de firestore que utiliza notiu sin conectarse a una base de datos real

type Data = Record<string, any>;

const store = new Map<string, Data>();
let autoId = 0;

// clonacion de datos
// crea copias independientes para evitar modificaciones accidentales de los datos almacenados

const clone = <T>(v: T): T => structuredClone(v);

// acceso a campos y comparacion de valores
// permite consultar propiedades anidadas y comparar valores simples o fechas

const getField = (d: Data, f: string) =>
  f.split(".").reduce((o: any, k) => (o == null ? undefined : o[k]), d);

const cmp = (a: any, b: any) => {
  const va = a instanceof Date ? a.getTime() : a;
  const vb = b instanceof Date ? b.getTime() : b;

  return va < vb ? -1 : va > vb ? 1 : 0;
};

// clase snap para representar documentos consultados
// proporciona acceso al identificador, existencia y contenido de un documento

class Snap {
  constructor(
    public ref: DocRef,
    private d: Data | undefined
  ) {}

  get id() {
    return this.ref.id;
  }

  get exists() {
    return this.d !== undefined;
  }

  data() {
    return this.d ? clone(this.d) : undefined;
  }

  get(f: string) {
    return this.d ? getField(this.d, f) : undefined;
  }
}

// clase docref para administrar documentos
// permite obtener, crear, actualizar y eliminar documentos de la base de datos simulada

class DocRef {
  constructor(public path: string) {}

  get id() {
    return this.path.split("/").pop()!;
  }

  collection(name: string) {
    return new Query(`${this.path}/${name}`);
  }

  async get() {
    return new Snap(
      this,
      store.has(this.path) ? clone(store.get(this.path)!) : undefined
    );
  }

  async set(data: Data, opts?: { merge?: boolean }) {
    const clean = JSON.parse(
      JSON.stringify(data, (_k, v) =>
        v instanceof Date ? { __d: v.toISOString() } : v
      ),
      (_k, v) => (v && v.__d ? new Date(v.__d) : v)
    );

    store.set(
      this.path,
      opts?.merge
        ? { ...(store.get(this.path) ?? {}), ...clean }
        : clean
    );
  }

  async update(data: Data) {
    if (!store.has(this.path)) {
      throw new Error("NOT_FOUND " + this.path);
    }

    store.set(this.path, {
      ...store.get(this.path)!,
      ...clone(data),
    });
  }

  async delete() {
    store.delete(this.path);
  }
}

// clase query para construir consultas
// permite filtrar, ordenar y limitar los documentos de una coleccion o subcoleccion

class Query {
  constructor(
    public path: string,
    private filters: [string, string, any][] = [],
    private order?: [string, string],
    private lim?: number
  ) {}

  doc(id?: string) {
    return new DocRef(`${this.path}/${id ?? `auto${++autoId}`}`);
  }

  where(f: string, op: string, v: any) {
    return new Query(
      this.path,
      [...this.filters, [f, op, v]],
      this.order,
      this.lim
    );
  }

  orderBy(f: string, dir = "asc") {
    return new Query(this.path, this.filters, [f, dir], this.lim);
  }

  limit(n: number) {
    return new Query(this.path, this.filters, this.order, n);
  }

  // ejecucion interna de consultas
  // aplica los filtros, ordenamientos y limites para obtener los documentos correspondientes

  private run() {
    const depth = this.path.split("/").length + 1;

    let docs = [...store.entries()]
      .filter(
        ([p]) =>
          p.startsWith(this.path + "/") &&
          p.split("/").length === depth
      )
      .filter(([, d]) =>
        this.filters.every(([f, op, v]) => {
          const x = getField(d, f);

          if (op === "==") {
            return x instanceof Date ? cmp(x, v) === 0 : x === v;
          }

          // comportamiento del operador distinto de firestore
          // excluye los documentos que no contienen el campo consultado

          if (op === "!=") {
            return (
              x !== undefined &&
              (x instanceof Date ? cmp(x, v) !== 0 : x !== v)
            );
          }

          if (op === "array-contains") {
            return Array.isArray(x) && x.includes(v);
          }

          if (op === "<=") {
            return x !== undefined && x !== null && cmp(x, v) <= 0;
          }

          if (op === "in") {
            return (v as any[]).includes(x);
          }

          throw new Error("op " + op);
        })
      );

    if (this.order) {
      const [f, dir] = this.order;

      docs = docs
        .filter(([, d]) => getField(d, f) !== undefined)
        .sort(
          ([, a], [, b]) =>
            cmp(getField(a, f), getField(b, f)) *
            (dir === "desc" ? -1 : 1)
        );
    }

    if (this.lim !== undefined) {
      docs = docs.slice(0, this.lim);
    }

    return docs.map(([p, d]) => new Snap(new DocRef(p), clone(d)));
  }

  // consulta de documentos y conteo de resultados
  // devuelve los documentos encontrados y permite consultar la cantidad de resultados

  async get() {
    const docs = this.run();

    return {
      docs,
      size: docs.length,
      empty: docs.length === 0,
      forEach: (fn: any) => docs.forEach(fn),
    };
  }

  count() {
    return {
      get: async () => ({
        data: () => ({ count: this.run().length }),
      }),
    };
  }
}

// instancia de firestore falsa
// proporciona los metodos principales de acceso a colecciones, transacciones y operaciones por lotes

export const fakeDb = {
  settings() {},

  collection: (name: string) => new Query(name),

  // ejecucion de transacciones simuladas
  // permite leer y escribir documentos de inmediato porque las pruebas no tienen concurrencia real

  async runTransaction<T>(
    fn: (tx: any) => Promise<T>
  ): Promise<T> {
    const tx = {
      get: (r: DocRef) => r.get(),

      set: (r: DocRef, d: Data, o?: any) => {
        void r.set(d, o);
        return tx;
      },

      update: (r: DocRef, d: Data) => {
        void r.update(d);
        return tx;
      },

      delete: (r: DocRef) => {
        void r.delete();
        return tx;
      },
    };

    return fn(tx);
  },

  // ejecucion de operaciones por lotes
  // agrupa escrituras, actualizaciones y eliminaciones para ejecutarlas mediante commit

  batch() {
    const ops: (() => Promise<void>)[] = [];

    return {
      set: (r: DocRef, d: Data, o?: any) =>
        ops.push(() => r.set(d, o)),

      update: (r: DocRef, d: Data) =>
        ops.push(() => r.update(d)),

      delete: (r: DocRef) =>
        ops.push(() => r.delete()),

      commit: async () => {
        for (const op of ops) {
          await op();
        }
      },
    };
  },
};

// exportacion del almacenamiento simulado
// permite acceder directamente a los documentos para verificarlos durante las pruebas

export const fakeStore = store;
