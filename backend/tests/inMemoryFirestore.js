/**
 * Minimal in-memory Firestore + Firebase Auth test double used ONLY by automated tests
 * under backend/tests/. Never imported by production server code.
 */
export function createInMemoryDb() {
  const collections = new Map();

  function getColMap(name) {
    if (!collections.has(name)) {
      collections.set(name, new Map());
    }
    return collections.get(name);
  }

  function makeDocSnapshot(id, data) {
    return {
      id,
      exists: data !== undefined,
      data: () => (data !== undefined ? structuredClone(data) : undefined),
      ref: null,
    };
  }

  function makeDocRef(colName, id) {
    const ref = {
      id,
      _colName: colName,
      async get() {
        const raw = getColMap(colName).get(id);
        const snap = makeDocSnapshot(id, raw);
        snap.ref = ref;
        return snap;
      },
      async set(data, options = {}) {
        const map = getColMap(colName);
        if (options.merge && map.has(id)) {
          map.set(id, { ...map.get(id), ...structuredClone(data) });
        } else {
          map.set(id, structuredClone(data));
        }
      },
      async update(patch) {
        const map = getColMap(colName);
        if (!map.has(id)) {
          throw new Error(`Document ${colName}/${id} does not exist`);
        }
        map.set(id, { ...map.get(id), ...structuredClone(patch) });
      },
      async delete() {
        getColMap(colName).delete(id);
      },
    };
    return ref;
  }

  function makeQuerySnapshot(docs) {
    return {
      size: docs.length,
      empty: docs.length === 0,
      forEach(cb) {
        docs.forEach(cb);
      },
    };
  }

  return {
    collection(colName) {
      return {
        doc(id) {
          return makeDocRef(colName, id);
        },
        where(field, op, value) {
          return {
            async get() {
              const map = getColMap(colName);
              const matched = [];
              for (const [id, data] of map.entries()) {
                if (op === '==' && data[field] === value) {
                  const snap = makeDocSnapshot(id, data);
                  snap.ref = makeDocRef(colName, id);
                  matched.push(snap);
                }
              }
              return makeQuerySnapshot(matched);
            },
          };
        },
        async get() {
          const map = getColMap(colName);
          const docs = [];
          for (const [id, data] of map.entries()) {
            const snap = makeDocSnapshot(id, data);
            snap.ref = makeDocRef(colName, id);
            docs.push(snap);
          }
          return makeQuerySnapshot(docs);
        },
      };
    },
    batch() {
      const ops = [];
      return {
        delete(ref) {
          ops.push(() => ref.delete());
        },
        update(ref, patch) {
          ops.push(() => ref.update(patch));
        },
        set(ref, data, options) {
          ops.push(() => ref.set(data, options));
        },
        async commit() {
          for (const fn of ops) await fn();
        },
      };
    },
  };
}

export function createMockAuth(usersByToken) {
  const deletedUsers = [];
  return {
    deletedUsers,
    async verifyIdToken(token) {
      const user = usersByToken[token];
      if (!user) throw new Error('Invalid token');
      return user;
    },
    async deleteUser(uid) {
      deletedUsers.push(uid);
    },
  };
}
