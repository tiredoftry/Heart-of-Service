import express from 'express';
import authRouter from './authRoutes';
import classRouter from './classRoutes';
import { authMiddleware } from '../middleware/auth';

const router = express.Router();

// Health check for the API
router.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok' });
});

// Mount routers
router.use('/auth', authRouter);
router.use('/class', authMiddleware, classRouter);

// A public endpoint to get the list of classes for the login screen
router.get('/classes', async (req, res) => {
    // In a real app, you might want to limit the fields returned
    const { db } = await import('../utils/db.server');
    const classes = await db.classInfo.findMany({ select: { id: true, name: true, logoUrl: true }});
    res.json(classes);
});

export default router;
