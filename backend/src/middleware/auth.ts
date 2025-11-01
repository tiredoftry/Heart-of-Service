import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

// Fix: Changed interface to a type with an intersection to correctly extend the express.Request type.
// This ensures that all properties of the original Request object (like headers and params) are available.
export type AuthRequest = Request & {
    user?: {
        userId: string;
        email: string;
        classId: string;
        globalRole: string | null;
    };
};

export const authMiddleware = (req: AuthRequest, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Authorization token required.' });
    }

    const token = authHeader.split(' ')[1];

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET!);
        req.user = decoded as AuthRequest['user'];
        next();
    } catch (error) {
        return res.status(401).json({ error: 'Invalid or expired token.' });
    }
};