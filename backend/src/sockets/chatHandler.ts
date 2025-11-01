import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { db } from '../utils/db.server';

// Fix: Changed interface to a type with an intersection to correctly extend the socket.io.Socket type.
// This ensures that all properties of the original Socket object (like handshake, join, on) are available.
type SocketWithAuth = Socket & {
    user?: {
        userId: string;
        email: string;
        classId: string;
    };
}

export const chatHandler = (io: Server) => {
    // Middleware to authenticate socket connections
    io.use((socket: SocketWithAuth, next) => {
        const token = socket.handshake.auth.token;
        const classId = socket.handshake.auth.classId;
        if (!token || !classId) {
            return next(new Error('Authentication error'));
        }
        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
            socket.user = { userId: decoded.userId, email: decoded.email, classId };
            next();
        } catch (err) {
            next(new Error('Authentication error'));
        }
    });

    io.on('connection', (socket: SocketWithAuth) => {
        console.log(`User connected: ${socket.user?.email}`);

        // Join a room for the class
        socket.join(socket.user!.classId);
        // Join a room for general announcements
        socket.join('group-all');
        // Join a personal room for direct messages
        socket.join(socket.user!.userId);


        socket.on('sendMessage', async (data) => {
            const { conversationId, message } = data;
            const senderId = socket.user!.userId;
            const classId = socket.user!.classId;
            
            try {
                const newMessage = await db.chatMessage.create({
                    data: {
                        conversationId,
                        senderId,
                        message,
                        classId,
                    }
                });

                // Determine who should receive the message
                if (conversationId.startsWith('group-')) {
                    // It's a group message, broadcast to the group room within the class
                    io.to(conversationId).emit('message', newMessage);
                } else {
                    // It's a direct message
                    const userIds = conversationId.split('_');
                    const recipientId = userIds.find(id => id !== senderId);
                    
                    // Emit to sender and recipient
                    io.to(senderId).to(recipientId!).emit('message', newMessage);
                }

            } catch (error) {
                console.error("Failed to save or send message:", error);
            }
        });

        socket.on('disconnect', () => {
            console.log(`User disconnected: ${socket.user?.email}`);
        });
    });
};