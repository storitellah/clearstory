/* Narretrieve Consent — IndexedDB storage.
 * Forms (drafts + submissions), cached assignments, and cached client-form PDFs
 * all live on-device so nothing is lost offline or across browser restarts.
 */
(function () {
  'use strict';

  const DB_NAME = 'narretrieve-consent';
  const DB_VERSION = 1;
  let dbPromise = null;

  function open() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('forms')) {
          const forms = db.createObjectStore('forms', { keyPath: 'id' });
          forms.createIndex('status', 'status');
          forms.createIndex('updatedAt', 'updatedAt');
        }
        if (!db.objectStoreNames.contains('assignments')) {
          db.createObjectStore('assignments', { keyPath: 'code' });
        }
        if (!db.objectStoreNames.contains('clientForms')) {
          db.createObjectStore('clientForms', { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  }

  function tx(storeName, mode, fn) {
    return open().then(
      (db) =>
        new Promise((resolve, reject) => {
          const transaction = db.transaction(storeName, mode);
          const store = transaction.objectStore(storeName);
          const result = fn(store);
          transaction.oncomplete = () => resolve(result && result.__value);
          transaction.onerror = () => reject(transaction.error);
        })
    );
  }

  function reqValue(request) {
    const holder = { __value: undefined };
    request.onsuccess = () => {
      holder.__value = request.result;
    };
    return holder;
  }

  const DB = {
    saveForm(form) {
      form.updatedAt = new Date().toISOString();
      return tx('forms', 'readwrite', (s) => reqValue(s.put(form))).then(() => form);
    },
    getForm(id) {
      return tx('forms', 'readonly', (s) => reqValue(s.get(id)));
    },
    listForms() {
      return tx('forms', 'readonly', (s) => reqValue(s.getAll())).then((forms) =>
        (forms || []).sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))
      );
    },
    deleteForm(id) {
      return tx('forms', 'readwrite', (s) => reqValue(s.delete(id)));
    },
    queuedForms() {
      return DB.listForms().then((forms) =>
        forms.filter((f) => f.status === 'ready' || f.status === 'failed')
      );
    },

    cacheAssignment(assignment) {
      assignment.cachedAt = new Date().toISOString();
      return tx('assignments', 'readwrite', (s) => reqValue(s.put(assignment)));
    },
    getAssignment(code) {
      return tx('assignments', 'readonly', (s) => reqValue(s.get(code)));
    },

    cacheClientForm(record) {
      return tx('clientForms', 'readwrite', (s) => reqValue(s.put(record)));
    },
    getClientForm(id) {
      return tx('clientForms', 'readonly', (s) => reqValue(s.get(id)));
    },
  };

  window.NRT_DB = DB;
})();
