/** Tab-scoped photo handoff across an authentication redirect. Never analytics. */
const DATABASE = 'seedream-reference-drafts';
const STORE = 'drafts';
const TAB_KEY = 'seedream:reference-draft:tab';
const MAX_AGE = 24 * 60 * 60 * 1000;
type ReferenceDraft = {
  id: string;
  context: string;
  savedAt: number;
  files: File[];
};

export function referenceDraftContext(
  prompt: string,
  model: string,
  operation: string
) {
  return JSON.stringify([prompt.trim(), model, operation]);
}

function tabId(create = false) {
  let id = sessionStorage.getItem(TAB_KEY);
  if (!id && create) {
    id = crypto.randomUUID();
    sessionStorage.setItem(TAB_KEY, id);
  }
  return id;
}

async function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore(STORE, { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error || new Error('Local reference storage unavailable'));
    request.onblocked = () =>
      reject(new Error('Local reference storage blocked'));
  });
}

async function transaction<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const request = action(tx.objectStore(STORE));
    tx.oncomplete = () => {
      db.close();
      resolve(request.result);
    };
    tx.onerror = tx.onabort = () => {
      db.close();
      reject(tx.error || new Error('Local reference storage failed'));
    };
  });
}

export async function saveLocalReferences(files: File[], context: string) {
  if (!files.length) {
    await clearLocalReferences();
    return;
  }
  if (
    files.length > 16 ||
    files.some(
      (file) => !/^image\//.test(file.type) || file.size > 10 * 1024 * 1024
    )
  )
    throw new Error('Invalid reference files');
  const id = tabId(true)!;
  await transaction('readwrite', (store) => {
    // Remove expired photos left behind by closed tabs when the store is used.
    const cursor = store.openCursor();
    cursor.onsuccess = () => {
      const row = cursor.result;
      if (!row) return;
      if (Date.now() - row.value.savedAt > MAX_AGE) row.delete();
      row.continue();
    };
    return store.put({
      id,
      context,
      savedAt: Date.now(),
      files,
    } satisfies ReferenceDraft);
  });
}

export async function loadLocalReferences(context: string): Promise<File[]> {
  const id = tabId();
  if (!id) return [];
  const draft = await transaction<ReferenceDraft | undefined>(
    'readonly',
    (store) => store.get(id)
  );
  if (!draft) return [];
  if (draft.context !== context || Date.now() - draft.savedAt > MAX_AGE) {
    await clearLocalReferences();
    return [];
  }
  return draft.files
    .filter(
      (file) =>
        file instanceof File &&
        file.type.startsWith('image/') &&
        file.size <= 10 * 1024 * 1024
    )
    .slice(0, 16);
}

export async function clearLocalReferences() {
  const id = tabId();
  if (id) await transaction('readwrite', (store) => store.delete(id));
}
