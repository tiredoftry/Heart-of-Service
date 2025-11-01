import express from 'express';
import { getClassData, rsvpToEvent } from '../services/classService';
import { AuthRequest } from '../middleware/auth';

const router = express.Router();

// This single endpoint fetches all the necessary data for a class in one go.
// This is more efficient than making separate requests for users, events, prayers, etc.
router.get('/:classId/data', async (req: AuthRequest, res) => {
    const { classId } = req.params;
    const requestor = req.user!;
    
    // Security check: ensure the user is requesting data for the class they are logged into
    if (requestor.classId !== classId && requestor.globalRole !== 'GLOBAL_ADMIN') {
        return res.status(403).json({ error: 'Forbidden: You can only access data for your current class.' });
    }

    try {
        const data = await getClassData(classId, requestor.userId);
        res.status(200).json(data);
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// Example of a specific action endpoint
router.post('/:classId/events/:eventId/rsvp', async (req: AuthRequest, res) => {
    const { classId, eventId } = req.params;
    const requestor = req.user!;

    if (requestor.classId !== classId && requestor.globalRole !== 'GLOBAL_ADMIN') {
        return res.status(403).json({ error: 'Forbidden' });
    }

    try {
        const updatedEvent = await rsvpToEvent(eventId, requestor.userId, classId);
        res.status(200).json(updatedEvent);
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});


// Placeholder for other CRUD operations.
// In a full implementation, you would have POST, PUT, DELETE routes for each data type.
// Example:
// router.post('/:classId/events', createEventHandler);
// router.put('/:classId/events/:eventId', updateEventHandler);
// router.delete('/:classId/events/:eventId', deleteEventHandler);


export default router;
