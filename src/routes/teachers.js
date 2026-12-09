import express from 'express';
import { ObjectId } from 'mongodb';

/**
 * Teachers API routes:
 * - GET /teachers: list all teachers
 * - GET /teachers/:id/lessons: view a teacher and all lessons they teach
 */
export function createTeachersRouter(db) {
  const router = express.Router();
  const teacherCollection = db.collection('teacher');
  const lessonCollection = db.collection('lesson');

  router.get('/', async (req, res) => {
    try {
      const teachers = await teacherCollection.find({}).toArray();
      return res.json(teachers);
    } catch (error) {
      return res.status(500).json({ error: 'Failed to retrieve teachers', details: error.message });
    }
  });

  router.get('/:id/lessons', async (req, res) => {
    try {
      const { id } = req.params;
      if (!ObjectId.isValid(id)) {
        return res.status(400).json({ error: 'Invalid teacher id format' });
      }

      const teacher = await teacherCollection.findOne({ _id: new ObjectId(id) });
      if (!teacher) {
        return res.status(404).json({ error: 'Teacher not found' });
      }

      const lessons = await lessonCollection.find({ teacherId: id }).toArray();
      return res.json({ teacher, lessons });
    } catch (error) {
      return res.status(500).json({ error: 'Failed to retrieve teacher lessons', details: error.message });
    }
  });

  return router;
}
