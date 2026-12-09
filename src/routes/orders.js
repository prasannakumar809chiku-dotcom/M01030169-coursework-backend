import express from 'express';
import { ObjectId } from 'mongodb';

const NAME_PATTERN = /^[A-Za-z\s]+$/;
const PHONE_PATTERN = /^[0-9]+$/;

/**
 * Validates customer order payload and inserts a new document into the order collection.
 */
export function createOrdersRouter(db) {
  const router = express.Router();
  const orderCollection = db.collection('order');
  const lessonCollection = db.collection('lesson');

  router.post('/', async (req, res) => {
    try {
      const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
      const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
      const items = Array.isArray(req.body?.items) ? req.body.items : [];

      if (!name || !NAME_PATTERN.test(name)) {
        return res.status(400).json({ error: 'Customer name must contain letters only' });
      }

      if (!phone || !PHONE_PATTERN.test(phone)) {
        return res.status(400).json({ error: 'Phone number must contain digits only' });
      }

      if (items.length === 0) {
        return res.status(400).json({ error: 'Order must contain at least one lesson item' });
      }

      const normalizedItems = [];
      for (const item of items) {
        const lessonId = typeof item?.lessonId === 'string' ? item.lessonId.trim() : '';
        const quantity = Number(item?.quantity);

        if (!ObjectId.isValid(lessonId)) {
          return res.status(400).json({ error: `Invalid lessonId: ${lessonId}` });
        }
        if (!Number.isInteger(quantity) || quantity <= 0) {
          return res.status(400).json({ error: 'Item quantity must be a positive integer' });
        }

        const lesson = await lessonCollection.findOne({ _id: new ObjectId(lessonId) });
        if (!lesson) {
          return res.status(404).json({ error: `Lesson not found: ${lessonId}` });
        }
        if (lesson.spaces < quantity) {
          return res.status(409).json({
            error: `Not enough spaces for ${lesson.subject} (available: ${lesson.spaces})`,
          });
        }

        normalizedItems.push({
          lessonId,
          subject: lesson.subject,
          price: lesson.price,
          quantity,
        });
      }

      const orderDoc = {
        name,
        phone,
        items: normalizedItems,
        createdAt: new Date().toISOString(),
      };

      const insertResult = await orderCollection.insertOne(orderDoc);

      return res.status(201).json({
        _id: insertResult.insertedId,
        ...orderDoc,
      });
    } catch (error) {
      return res.status(500).json({ error: 'Failed to save order', details: error.message });
    }
  });

  return router;
}
