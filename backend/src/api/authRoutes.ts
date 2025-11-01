import express from 'express';
import { loginUser, getMe } from '../services/authService';
import { authMiddleware } from '../middleware/auth';

const router = express.Router();

router.post('/login', async (req, res) => {
    const { email, password, classId } = req.body;

    if (!email || !password || !classId) {
        return res.status(400).json({ error: 'Email, password, and classId are required.' });
    }

    try {
        const result = await loginUser(email, password, classId);
        if (result) {
            res.status(200).json(result);
        } else {
            res.status(401).json({ error: 'Invalid credentials or access denied.' });
        }
    } catch (error: any) {
        console.error('Login error:', error);
        res.status(500).json({ error: error.message || 'An internal server error occurred.' });
    }
});

router.get('/me', authMiddleware, async (req, res) => {
    try {
        const result = await getMe(req.user!.userId, req.user!.classId);
        res.status(200).json(result);
    } catch (error: any) {
        console.error('GetMe error:', error);
        res.status(500).json({ error: error.message || 'An internal server error occurred.' });
    }
});

export default router;
