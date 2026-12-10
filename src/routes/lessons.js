import express from 'express';
import { ObjectId } from 'mongodb';

const ALLOWED_UPDATE_FIELDS = [
  'subject',
  'location',
  'price',
  'spaces',
  'image',
  'teacherId',
  'ageGroup',
  'durationMinutes',
  'description',
];

/**
 * Escapes special regular-expression characters in user search input.
 */
function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Builds the MongoDB filter object for GET /lessons.
 */
export function buildLessonFilter({ q, teacherId } = {}) {
  const conditions = [];

  if (teacherId && String(teacherId).trim()) {
    conditions.push({ teacherId: String(teacherId).trim() });
  }

  if (q && String(q).trim()) {
    const term = String(q).trim();
    const escaped = escapeRegex(term);
    const regex = new RegExp(escaped, 'i');
    const orClauses = [
      { subject: regex },
      { location: regex },
      { $expr: { $regexMatch: { input: { $toString: '$price' }, regex: escaped } } },
      { $expr: { $regexMatch: { input: { $toString: '$spaces' }, regex: escaped } } },
    ];

    conditions.push({ $or: orClauses });
  }

  if (conditions.length === 0) return {};
  if (conditions.length === 1) return conditions[0];
  return { $and: conditions };
}

/**
 * Creates Express routes for lessons:
 * - GET /lessons
 * - GET /lessons/:id
 * - PUT /lessons/:id
 */
export function createLessonsRouter(db) {
  const router = express.Router();
  const lessonCollection = db.collection('lesson');
  const teacherCollection = db.collection('teacher');

  // Retrieve all lessons (with optional ?q= search and ?teacherId= filter)
  router.get('/', async (req, res) => {
    try {
      const filter = buildLessonFilter({
        q: req.query.q,
        teacherId: req.query.teacherId,
      });
      const lessons = await lessonCollection.find(filter).toArray();
      return res.json(lessons);
    } catch (error) {
      return res.status(500).json({ error: 'Failed to retrieve lessons', details: error.message });
    }
  });

  // Retrieve a single lesson along with its assigned teacher profile
  router.get('/:id', async (req, res) => {
    try {
      const { id } = req.params;
      if (!ObjectId.isValid(id)) {
        return res.status(400).json({ error: 'Invalid lesson id format' });
      }

      const lesson = await lessonCollection.findOne({ _id: new ObjectId(id) });
      if (!lesson) {
        return res.status(404).json({ error: 'Lesson not found' });
      }

      let teacher = null;
      if (lesson.teacherId && ObjectId.isValid(lesson.teacherId)) {
        teacher = await teacherCollection.findOne({ _id: new ObjectId(lesson.teacherId) });
      }

      return res.json({ ...lesson, teacher });
    } catch (error) {
      return res.status(500).json({ error: 'Failed to retrieve lesson details', details: error.message });
    }
  });

  // Update lesson attributes and/or available spaces
  router.put('/:id', async (req, res) => {
    try {
      const { id } = req.params;
      if (!ObjectId.isValid(id)) {
        return res.status(400).json({ error: 'Invalid lesson id format' });
      }

      const updates = {};
      for (const field of ALLOWED_UPDATE_FIELDS) {
        if (req.body && Object.prototype.hasOwnProperty.call(req.body, field)) {
          updates[field] = req.body[field];
        }
      }

      if (Object.keys(updates).length === 0) {
        return res.status(400).json({ error: 'No valid update fields provided' });
      }

      if (updates.spaces !== undefined) {
        const parsedSpaces = Number(updates.spaces);
        if (!Number.isInteger(parsedSpaces) || parsedSpaces < 0) {
          return res.status(400).json({ error: 'spaces must be a non-negative integer' });
        }
        updates.spaces = parsedSpaces;
      }

      if (updates.price !== undefined) {
        const parsedPrice = Number(updates.price);
        if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
          return res.status(400).json({ error: 'price must be a non-negative number' });
        }
        updates.price = parsedPrice;
      }

      const result = await lessonCollection.findOneAndUpdate(
        { _id: new ObjectId(id) },
        { $set: updates },
        { returnDocument: 'after' }
      );

      if (!result) {
        return res.status(404).json({ error: 'Lesson not found' });
      }

      return res.json(result);
    } catch (error) {
      return res.status(500).json({ error: 'Failed to update lesson', details: error.message });
    }
  });

  return router;
}
