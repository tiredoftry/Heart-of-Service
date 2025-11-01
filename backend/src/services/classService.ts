import { db } from '../utils/db.server';
import { Prisma } from '@prisma/client';

// A single function to get all data for a class.
// This is more efficient than making multiple separate API calls from the frontend.
export const getClassData = async (classId: string, userId: string) => {
    const classInfo = await db.classInfo.findUnique({
        where: { id: classId },
        include: {
            roles: true,
            memberships: true,
            events: { include: { attendees: true } },
            prayerRequests: { include: { emotes: true, prayingUsers: true } },
            chatMessages: true,
            attendanceRecords: true,
            financialRecords: true,
            billingRecords: true,
            paymentRecords: true,
            newsArticles: true,
            recipes: true,
            campaigns: true,
            campaignTransactions: true,
            financialAccounts: true,
        }
    });

    if (!classInfo) {
        throw new Error("Class not found");
    }

    const allUserIdsInClass = classInfo.memberships.map(m => m.userId);
    const usersInClassRaw = await db.user.findMany({
        where: { id: { in: allUserIdsInClass } }
    });
    
    // Omit passwords before sending to client
    const usersInClass = usersInClassRaw.map(({ password, ...user }) => user);

    const buildClassMember = (user: Omit<typeof usersInClassRaw[0], 'password'>) => {
        const membership = classInfo.memberships.find(m => m.userId === user.id);
        const role = classInfo.roles.find(r => r.id === membership?.roleId);
        if (!role || !membership) return null;

        const { globalRole, ...userProps } = user;
        return {
            ...userProps,
            role,
            active: membership.active,
            classJoinDate: membership.classJoinDate as any, // Prisma Decimal needs casting
            newsletterPreferences: membership.newsletterPreferences as any,
        };
    };
    
    const users = usersInClass.map(buildClassMember).filter(Boolean);
    const events = classInfo.events.map(e => ({...e, attendees: e.attendees.map(a => a.id)}));

    return {
        users,
        events,
        prayerRequests: classInfo.prayerRequests.map(p => ({...p, emotes: p.emotes as any, prayingUsers: p.prayingUsers.map(u => u.id)})),
        chatMessages: classInfo.chatMessages,
        attendanceRecords: classInfo.attendanceRecords.map(a => ({...a, presentMembers: a.presentMembers as any})),
        financialRecords: classInfo.financialRecords,
        billingRecords: classInfo.billingRecords,
        paymentRecords: classInfo.paymentRecords,
        newsArticles: classInfo.newsArticles,
        recipes: classInfo.recipes,
        campaigns: classInfo.campaigns,
        campaignTransactions: classInfo.campaignTransactions,
    };
};

// Fix: Implemented and exported the missing rsvpToEvent function.
export const rsvpToEvent = async (eventId: string, userId: string, classId: string) => {
    const event = await db.event.findUnique({
        where: { id: eventId },
        include: { attendees: { select: { id: true } } }
    });

    if (!event || event.classId !== classId) {
        throw new Error("Event not found in this class.");
    }

    const isAttending = event.attendees.some(attendee => attendee.id === userId);

    const updatedEvent = await db.event.update({
        where: { id: eventId },
        data: {
            attendees: {
                [isAttending ? 'disconnect' : 'connect']: { id: userId }
            }
        },
        include: { attendees: true }
    });

    // The frontend expects an array of user IDs, which matches the optimistic update
    return { ...updatedEvent, attendees: updatedEvent.attendees.map(a => a.id) };
};
