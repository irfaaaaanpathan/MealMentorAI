import { Router } from 'express';
import { getReleasesFeed } from '../controllers/releasesController.js';

const router = Router();

router.get('/', getReleasesFeed);

export default router;
