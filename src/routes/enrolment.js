import express from 'express';
import { ObjectId } from 'mongodb';

/**
 * Enrolment API route:
 * - GET /enrolment/:lessonid: returns total spaces purchased across saved orders
 */
export function createEnrolmentRouter(db) {
  const router = express.Router();
  const lessonCollection = db.collection('lesson');
  const orderCollection = db.collection('order');

  router.get('/:lessonid', async (req, res) => {
    try {
      const { lessonid } = req.params;
      if (!ObjectId.isValid(lessonid)) {
        return res.status(400).json({ error: 'Invalid lessonid format' });
      }

      const lesson = await lessonCollection.findOne({ _id: new ObjectId(lessonid) });
      if (!lesson) {
        return res.status(404).json({ error: 'Lesson not found' });
      }

      const orders = await orderCollection.find({ 'items.lessonId': lessonid }).toArray();
      let purchasedSpaces = 0;
      for (const order of orders) {
        for (const item of order.items || []) {
          if (item.lessonId === lessonid) {
            purchasedSpaces += Number(item.quantity) || 0;
          }
        }
      }

      return res.json({
        lessonId: lessonid,
        subject: lesson.subject,
        purchasedSpaces,
        availableSpaces: lesson.spaces,
      });
    } catch (error) {
      return res.status(500).json({ error: 'Failed to calculate enrolment', details: error.message });
    }
  });

  return router;
}
