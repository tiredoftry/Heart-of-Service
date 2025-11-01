import { db } from '../utils/db.server';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '@prisma/client';

export const loginUser = async (email: string, password: string, classId: string) => {
    const user = await db.user.findUnique({
        where: { email: email.toLowerCase() },
    });

    if (!user) {
        throw new Error('Invalid credentials.');
    }
    
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
        throw new Error('Invalid credentials.');
    }
    
    const classInfo = await db.classInfo.findUnique({
        where: { id: classId },
        include: { memberships: true, roles: true }
    });

    if (!classInfo) {
        throw new Error('Class not found.');
    }

    if (user.globalRole !== 'GLOBAL_ADMIN') {
         const membership = classInfo.memberships.find(m => m.userId === user.id && m.active);
        if (!membership) {
            throw new Error('Access to this class is denied or your account is inactive.');
        }
    }

    const token = jwt.sign(
        { userId: user.id, email: user.email, classId: classId, globalRole: user.globalRole },
        process.env.JWT_SECRET!,
        { expiresIn: '24h' }
    );

    const { password: _, ...userWithoutPassword } = user;

    return { token, user: userWithoutPassword, classInfo };
};


export const getMe = async (userId: string, classId: string) => {
    const user = await db.user.findUnique({ where: { id: userId } });
    if (!user) throw new Error('User not found.');

    const classInfo = await db.classInfo.findUnique({
        where: { id: classId },
        include: { memberships: true, roles: true }
    });
    if (!classInfo) throw new Error('Class not found.');

    const { password: _, ...userWithoutPassword } = user;

    return { user: userWithoutPassword, classInfo };
};
