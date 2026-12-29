import { Router } from 'express';
import multer from 'multer';
import {
  uploadReport, analyzeReportText, getReports, getReport, deleteReportHandler, getLatestMarkers,
} from '../controllers/reportController.js';
import { authMiddleware, optionalAuth } from '../middleware/auth.js';

const router = Router();

// Configure multer for file upload (memory storage — we forward to Azure Blob)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 }, // 15MB limit
  fileFilter: (req, file, cb) => {
    const ext = (file.originalname || '').split('.').pop()?.toLowerCase();
    const allowedExtensions = ['pdf', 'jpg', 'jpeg', 'png', 'webp'];
    const allowedMimes = [
      'application/pdf',
      'application/x-pdf',
      'application/acrobat',
      'applications/vnd.pdf',
      'text/pdf',
      'text/x-pdf',
      'image/jpeg',
      'image/jpg',
      'image/pjpeg',
      'image/png',
      'image/x-png',
      'image/webp',
    ];

    const isExtAllowed = allowedExtensions.includes(ext);
    const isMimeAllowed = allowedMimes.includes(file.mimetype);

    // Also allow generic binary/octet-stream if the file has a valid extension (common in mobile document pickers)
    if (isExtAllowed || isMimeAllowed || (file.mimetype === 'application/octet-stream' && isExtAllowed)) {
      if (ext === 'pdf' && (!file.mimetype || file.mimetype === 'application/octet-stream')) {
        file.mimetype = 'application/pdf';
      }
      cb(null, true);
    } else {
      cb(new Error(`Unsupported file type (${file.mimetype || ext}). Please upload a PDF, JPG, or PNG report.`));
    }
  },
});

// Middleware wrapper to handle multer errors gracefully
const handleUpload = (req, res, next) => {
  upload.single('report')(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      return res.status(400).json({ success: false, error: `Upload error: ${err.message}` });
    } else if (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
    next();
  });
};

// POST /api/reports/upload — Upload report file (supports both authenticated and demo mobile uploads)
router.post('/upload', optionalAuth, handleUpload, uploadReport);

// POST /api/reports/analyze — Analyze report text
router.post('/analyze', optionalAuth, analyzeReportText);

// GET /api/reports — Get all reports (protected)
router.get('/', authMiddleware, getReports);

// GET /api/reports/markers/latest — Get latest health markers (protected)
router.get('/markers/latest', authMiddleware, getLatestMarkers);

// GET /api/reports/:id — Get a single report (protected)
router.get('/:id', authMiddleware, getReport);

// DELETE /api/reports/:id — Delete a report (protected)
router.delete('/:id', authMiddleware, deleteReportHandler);

export default router;
