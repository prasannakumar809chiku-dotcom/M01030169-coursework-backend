import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const imagesDir = path.resolve(__dirname, '../../public/images');

/**
 * Serves static lesson images from /images and returns a structured 404 JSON
 * response whenever a requested image file does not exist.
 */
export function createImageRouter() {
  const router = express.Router();

  // Serve existing static files inside public/images
  router.use(express.static(imagesDir, { fallthrough: true }));

  // Missing-image handler: runs only if express.static did not find the file
  router.use((req, res) => {
    res.status(404).json({
      error: 'Image not found',
      requestedFile: req.path.replace(/^\/+/, ''),
    });
  });

  return router;
}
