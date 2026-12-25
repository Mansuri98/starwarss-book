import type { Backend } from "./backend";
import type { StageScene } from "./scene";
import { aspectRatio, type Project, type Shot } from "./types";

type Saved = Omit<Project, "videoUrl" | "downloadUrl"> & { file: Blob };

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("lacquer", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("drafts", { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function store<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction("drafts", mode);
      const req = run(tx.objectStore("drafts"));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export function draftSize(shot: Pick<Shot, "aspect">) {
  const ratio = aspectRatio(shot.aspect);
  const even = (n: number) => Math.round(n / 2) * 2;
  return ratio >= 1 ? { width: even(720 * ratio), height: 720 } : { width: 720, height: even(720 / ratio) };
}

/** Works with no accounts and no keys. Films the 3D preview and keeps the files in this browser. */
export function draftBackend(opts: {
  scene: () => StageScene | null;
  onProgress: (p: number) => void;
  signal: () => AbortSignal;
}): Backend {
  const show = ({ file, ...rest }: Saved): Project => {
    const url = URL.createObjectURL(file);
    return { ...rest, videoUrl: url, downloadUrl: url };
  };
  return {
    kind: "draft",
    async list() {
      // Private windows can refuse storage. The studio still works, it just forgets.
      const saved = await store<Saved[]>("readonly", (s) => s.getAll()).catch(() => []);
      return saved.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(show);
    },
    async create(id, shot) {
      const scene = opts.scene();
      if (!scene) throw new Error("Drafts need 3D graphics, which this browser has turned off.");
      const file = await scene.record({
        ...draftSize(shot),
        seconds: shot.duration,
        signal: opts.signal(),
        onProgress: opts.onProgress,
      });
      const saved: Saved = {
        ...shot,
        id,
        status: "done",
        progress: null,
        error: null,
        availableUntil: null,
        costUsd: 0,
        audio: false,
        createdAt: new Date().toISOString(),
        file,
      };
      await store("readwrite", (s) => s.put(saved)).catch(() => undefined);
      return show(saved);
    },
    refresh: () => Promise.reject(new Error("Drafts are finished as soon as they are saved.")),
    async remove(id) {
      await store("readwrite", (s) => s.delete(id)).catch(() => undefined);
    },
  };
}
