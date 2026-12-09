import { ObjectId } from 'mongodb';

/**
 * Lightweight in-memory MongoDB collection mock for fast unit/API tests.
 * Supports ObjectId matching, RegExp, $or, $and, and $expr/$regexMatch on $toString.
 */
export function createMockDb({ lessons = [], teachers = [], orders = [] } = {}) {
  const store = {
    lesson: lessons.map((item) => ({ ...item })),
    teacher: teachers.map((item) => ({ ...item })),
    order: orders.map((item) => ({ ...item })),
  };

  function getNested(doc, dottedKey) {
    return dottedKey.split('.').reduce((acc, part) => {
      if (Array.isArray(acc)) return acc.map((el) => el?.[part]);
      return acc?.[part];
    }, doc);
  }

  function matches(doc, filter) {
    if (!filter || Object.keys(filter).length === 0) return true;
    if (filter.$and) return filter.$and.every((sub) => matches(doc, sub));
    if (filter.$or) return filter.$or.some((sub) => matches(doc, sub));
    if (filter.$expr?.$regexMatch) {
      const { input, regex } = filter.$expr.$regexMatch;
      const field = input.$toString.replace(/^\$/, '');
      return new RegExp(regex).test(String(doc[field] ?? ''));
    }

    return Object.entries(filter).every(([key, value]) => {
      const docVal = getNested(doc, key);
      if (Array.isArray(docVal)) {
        return docVal.some((entry) => String(entry) === String(value));
      }
      if (value instanceof RegExp) return value.test(String(docVal ?? ''));
      if (value instanceof ObjectId) return String(docVal) === String(value);
      return docVal === value;
    });
  }

  return {
    async command() {
      return { ok: 1 };
    },
    collection(name) {
      const docs = store[name];
      if (!docs) throw new Error(`Unexpected collection: ${name}`);

      return {
        find(filter = {}) {
          return {
            async toArray() {
              return docs.filter((doc) => matches(doc, filter));
            },
          };
        },
        async findOne(filter = {}) {
          return docs.find((doc) => matches(doc, filter)) || null;
        },
        async insertOne(doc) {
          const _id = doc._id || new ObjectId();
          const saved = { _id, ...doc };
          docs.push(saved);
          return { insertedId: _id };
        },
        async findOneAndUpdate(filter, update) {
          const target = docs.find((doc) => matches(doc, filter));
          if (!target) return null;
          if (update.$set) Object.assign(target, update.$set);
          return { ...target };
        },
      };
    },
  };
}
