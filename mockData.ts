import { User, ClassInfo, Membership, Event, PrayerRequest, ChatMessage, AttendanceRecord, FinancialRecord, NewsArticle, Recipe, PrayerStatus, Role, Permissions, Campaign, CampaignTransaction, UserNewsletterPreferences, BillingRecord, PaymentRecord } from './types';

// Passwords have been hashed with bcrypt.hashSync(password, 10)
const HASHED_PASSWORDS = {
    EXAMPLE: '$2a$10$fL..xY6.Yj6j.QAMk3VE/u0YvWv61N2m9bSHBCRG7.Y1.UY9xVpCe', // example
    PASSWORD123: '$2a$10$wT5aVPa15rA5dExU7iASKOSxJGpJsQ3PUk25y2PEp7Iylh9yXf9/2', // password123
    SERVICE: '$2a$10$Hl4T6nFzI.8.2nE72O0BzeQ6a6S/i62sAn55eId2/N6KYCAn.d8vK', // service
    SFRIEND: '$2a$10$5oKkO/R1zV4p.eA/lX8VauEa8i.0Y1yKjK/qB7x.G1.F2o.M9eW/O', // sfriend
};


const USER_IDS = {
    JOHN_DOE: 'user-1',
    JANE_SMITH: 'user-2',
    PETER_JONES: 'user-3',
    MARY_WILLIAMS: 'user-4',
    DAVID_BROWN: 'user-5',
    SARAH_MILLER: 'user-6',
    ADMIN: 'user-admin',
    LEADER: 'user-leader',
    TREASURER: 'user-treasurer',
    MODERATOR: 'user-moderator',
    GLOBAL_ADMIN: 'global-admin-1',
    RANDY_FRIEND: 'user-randy',
    SONDRA_FRIEND: 'user-sondra',
};

const CLASS_IDS = {
    HEART_OF_SERVICE: 'class-1',
    FAITH_BUILDERS: 'class-2',
};

const ACCOUNT_IDS = {
    GENERAL: 'acc-1',
    MISSIONS: 'acc-2',
};

const CAMPAIGN_IDS = {
    FALL_FESTIVAL: 'camp-1',
    YOUTH_TRIP: 'camp-2',
};

const ROLE_IDS = {
    HOS_ADMIN: 'role-hos-admin',
    HOS_LEADER: 'role-hos-leader',
    HOS_TREASURER: 'role-hos-treasurer',
    HOS_MODERATOR: 'role-hos-moderator',
    HOS_MEMBER: 'role-hos-member',
    HOS_LEADER_TREASURER: 'role-hos-leader-treasurer',
    FB_ADMIN: 'role-fb-admin',
    FB_MEMBER: 'role-fb-member',
}

// Fix: Add 'campaigns' to the base permissions object.
const createPermissions = (overrides: Partial<Permissions>): Permissions => {
    const base = {
        view: false, edit: false, delete: false
    };
    return {
        dashboard: { ...base, view: true },
        directory: { ...base, view: true },
        news: { ...base, view: true },
        events: { ...base, view: true },
        prayer: { ...base, view: true },
        recipes: { ...base, view: true },
        campaigns: { ...base, view: true },
        chat: { ...base, view: true, edit: true },
        attendance: { ...base },
        finance: { ...base },
        billing: { ...base },
        admin: { ...base },
        settings: { ...base },
        ...overrides
    };
};

const ALL_PERMISSIONS_SET = { view: true, edit: true, delete: true };

const HOS_ROLES: Role[] = [
    {
        id: ROLE_IDS.HOS_ADMIN,
        name: 'Admin',
        isSystemRole: true,
        permissions: createPermissions({
            directory: ALL_PERMISSIONS_SET,
            news: ALL_PERMISSIONS_SET,
            events: ALL_PERMISSIONS_SET,
            prayer: ALL_PERMISSIONS_SET,
            recipes: ALL_PERMISSIONS_SET,
            campaigns: ALL_PERMISSIONS_SET,
            chat: ALL_PERMISSIONS_SET,
            attendance: ALL_PERMISSIONS_SET,
            finance: ALL_PERMISSIONS_SET,
            billing: ALL_PERMISSIONS_SET,
            admin: ALL_PERMISSIONS_SET,
            settings: ALL_PERMISSIONS_SET,
        })
    },
    {
        id: ROLE_IDS.HOS_LEADER,
        name: 'Leader',
        isSystemRole: false,
        permissions: createPermissions({
            news: { view: true, edit: true, delete: false },
            events: { view: true, edit: true, delete: false },
            attendance: { view: true, edit: true, delete: false },
            campaigns: { view: true, edit: true, delete: false },
            admin: { view: true, edit: true, delete: false },
        })
    },
    {
        id: ROLE_IDS.HOS_TREASURER,
        name: 'Treasurer',
        isSystemRole: false,
        permissions: createPermissions({
            finance: ALL_PERMISSIONS_SET,
            billing: ALL_PERMISSIONS_SET,
        })
    },
    {
        id: ROLE_IDS.HOS_MODERATOR,
        name: 'Moderator',
        isSystemRole: false,
        permissions: createPermissions({
            prayer: { view: true, edit: true, delete: false },
            chat: { view: true, edit: true, delete: true },
            attendance: { view: true, edit: true, delete: false },
        })
    },
    {
        id: ROLE_IDS.HOS_MEMBER,
        name: 'Member',
        isSystemRole: true,
        permissions: createPermissions({
            prayer: { view: true, edit: true, delete: false }, // Can add/edit their own
            billing: { view: true, edit: false, delete: false },
        })
    },
    {
        id: ROLE_IDS.HOS_LEADER_TREASURER,
        name: 'Leader & Treasurer',
        isSystemRole: false,
        permissions: createPermissions({
            news: { view: true, edit: true, delete: false },
            events: { view: true, edit: true, delete: false },
            attendance: { view: true, edit: true, delete: false },
            campaigns: { view: true, edit: true, delete: false },
            admin: { view: true, edit: true, delete: false },
            finance: ALL_PERMISSIONS_SET,
            billing: ALL_PERMISSIONS_SET,
        })
    }
];

const FB_ROLES: Role[] = [
     {
        id: ROLE_IDS.FB_ADMIN,
        name: 'Admin',
        isSystemRole: true,
        permissions: createPermissions({
            directory: ALL_PERMISSIONS_SET,
            news: ALL_PERMISSIONS_SET,
            events: ALL_PERMISSIONS_SET,
            prayer: ALL_PERMISSIONS_SET,
            recipes: ALL_PERMISSIONS_SET,
            campaigns: ALL_PERMISSIONS_SET,
            chat: ALL_PERMISSIONS_SET,
            attendance: ALL_PERMISSIONS_SET,
            finance: ALL_PERMISSIONS_SET,
            billing: ALL_PERMISSIONS_SET,
            admin: ALL_PERMISSIONS_SET,
            settings: ALL_PERMISSIONS_SET,
        })
    },
    {
        id: ROLE_IDS.FB_MEMBER,
        name: 'Member',
        isSystemRole: true,
        permissions: createPermissions({
            prayer: { view: true, edit: true, delete: false }, // Can add/edit their own
            billing: { view: true, edit: false, delete: false },
        })
    }
];

export const MOCK_USERS: User[] = [
    {
        id: USER_IDS.JOHN_DOE,
        name: 'John Doe',
        email: 'john.doe@example.com',
        password: HASHED_PASSWORDS.EXAMPLE,
        theme: 'system',
        defaultView: 'dashboard',
        defaultClassId: CLASS_IDS.HEART_OF_SERVICE,
        isChurchMember: { value: true, shared: true },
        churchJoinDate: { value: '2018-03-15', shared: true },
        photoUrl: { value: 'https://i.pravatar.cc/150?u=user-1', shared: true },
        phone: { value: '555-0101', shared: true },
        address: { value: '123 Main St, Anytown, USA', shared: false },
        birthday: { value: { date: '1985-05-20', showYear: true }, shared: true },
        anniversary: { value: { date: '2010-06-12', showYear: true }, shared: true },
        spouse: { value: 'Jane Doe', shared: true },
        children: { value: ['Jimmy (10)', 'Jenny (8)'], shared: true },
        status: { value: 'Trusting in Him!', shared: true },
        bio: { value: 'Just a man trying to follow the path. My family and I have been members for 5 years and love this community.', shared: true },
        spiritualGifts: { value: ['Teaching', 'Service'], shared: false },
        areasOfInterest: { value: ['Youth Ministry', 'Community Outreach'], shared: true },
        chatAvailability: 'all',
        employer: { value: 'Anytown Tech', shared: true },
        jobTitle: { value: 'Senior Developer', shared: true },
        employmentStatus: { value: 'Full-time', shared: true },
        defaultOnlineVisibility: 'visible',
    },
    {
        id: USER_IDS.JANE_SMITH,
        name: 'Jane Smith',
        email: 'jane.smith@example.com',
        password: HASHED_PASSWORDS.PASSWORD123,
        theme: 'dark',
        defaultView: 'prayer',
        defaultClassId: CLASS_IDS.HEART_OF_SERVICE,
        isChurchMember: { value: true, shared: true },
        churchJoinDate: { value: '2020-01-20', shared: true },
        photoUrl: { value: 'https://i.pravatar.cc/150?u=user-2', shared: true },
        phone: { value: '555-0102', shared: true },
        address: { value: '456 Oak Ave, Anytown, USA', shared: true },
        birthday: { value: { date: '1990-11-02', showYear: false }, shared: true },
        anniversary: { value: { date: '', showYear: true }, shared: false },
        spouse: { value: '', shared: false },
        children: { value: [], shared: false },
        status: { value: 'Grateful for His blessings.', shared: true },
        bio: { value: 'I love singing in the choir and helping with the bake sales. Excited to see what God has in store for our class!', shared: true },
        spiritualGifts: { value: ['Encouragement', 'Hospitality'], shared: true },
        areasOfInterest: { value: ['Music Ministry', 'Womens Group'], shared: true },
        chatAvailability: 'all',
        employer: { value: 'General Hospital', shared: false },
        jobTitle: { value: 'Registered Nurse', shared: false },
        employmentStatus: { value: 'Full-time', shared: true },
        defaultOnlineVisibility: 'visible',
    },
     {
        id: USER_IDS.PETER_JONES,
        name: 'Peter Jones',
        email: 'peter.jones@example.com',
        password: HASHED_PASSWORDS.PASSWORD123,
        theme: 'light',
        defaultView: 'dashboard',
        defaultClassId: CLASS_IDS.HEART_OF_SERVICE,
        isChurchMember: { value: false, shared: true },
        churchJoinDate: { value: '', shared: false },
        photoUrl: { value: 'https://i.pravatar.cc/150?u=user-3', shared: true },
        phone: { value: '555-0103', shared: false },
        address: { value: '789 Pine Ln, Anytown, USA', shared: false },
        birthday: { value: { date: '1978-08-15', showYear: true }, shared: true },
        anniversary: { value: { date: '2005-09-21', showYear: true }, shared: true },
        spouse: { value: 'Mary Jones', shared: true },
        children: { value: [], shared: true },
        status: { value: '', shared: true },
        bio: { value: 'My wife and I are new to the area and looking to get connected.', shared: true },
        spiritualGifts: { value: [], shared: false },
        areasOfInterest: { value: ['Mens Group'], shared: true },
        chatAvailability: 'groups_only',
        employer: { value: 'Self-Employed', shared: true },
        jobTitle: { value: 'Contractor', shared: true },
        employmentStatus: { value: 'Self-Employed', shared: true },
        defaultOnlineVisibility: 'visible',
    },
    {
        id: USER_IDS.MARY_WILLIAMS,
        name: 'Mary Williams',
        email: 'mary.williams@example.com',
        password: HASHED_PASSWORDS.PASSWORD123,
        theme: 'system',
        defaultView: 'events',
        defaultClassId: CLASS_IDS.HEART_OF_SERVICE,
        isChurchMember: { value: true, shared: true },
        churchJoinDate: { value: '2015-07-11', shared: true },
        photoUrl: { value: 'https://i.pravatar.cc/150?u=user-4', shared: true },
        phone: { value: '555-0104', shared: true },
        address: { value: '321 Maple Dr, Anytown, USA', shared: false },
        birthday: { value: { date: '1988-02-28', showYear: true }, shared: true },
        anniversary: { value: { date: '', showYear: true }, shared: false },
        spouse: { value: '', shared: false },
        children: { value: ['Leo (5)'], shared: true },
        status: { value: 'Praying for our community.', shared: true },
        bio: { value: 'I coordinate the childrens Sunday school program. Feel free to reach out with any questions!', shared: true },
        spiritualGifts: { value: ['Administration', 'Mercy'], shared: true },
        areasOfInterest: { value: ['Childrens Ministry'], shared: true },
        chatAvailability: 'all',
        employer: { value: 'First Baptist Church', shared: true },
        jobTitle: { value: 'Children\'s Ministry Coordinator', shared: true },
        employmentStatus: { value: 'Part-time', shared: true },
        defaultOnlineVisibility: 'visible',
    },
    {
        id: USER_IDS.ADMIN,
        name: 'Admin User',
        email: 'admin@example.com',
        password: HASHED_PASSWORDS.PASSWORD123,
        theme: 'dark',
        defaultView: 'admin',
        defaultClassId: CLASS_IDS.HEART_OF_SERVICE,
        isChurchMember: { value: false, shared: false },
        churchJoinDate: { value: '', shared: false },
        photoUrl: { value: 'https://i.pravatar.cc/150?u=user-admin', shared: true },
        phone: { value: '', shared: false },
        address: { value: '', shared: false },
        birthday: { value: { date: '', showYear: true }, shared: false },
        anniversary: { value: { date: '', showYear: true }, shared: false },
        spouse: { value: '', shared: false },
        children: { value: [], shared: false },
        status: { value: '', shared: true },
        bio: { value: '', shared: false },
        spiritualGifts: { value: [], shared: false },
        areasOfInterest: { value: [], shared: false },
        chatAvailability: 'all',
        employer: { value: '', shared: false },
        jobTitle: { value: '', shared: false },
        employmentStatus: { value: '', shared: false },
        defaultOnlineVisibility: 'visible',
    } as User,
    {
        id: USER_IDS.LEADER,
        name: 'Class Leader',
        email: 'leader@example.com',
        password: HASHED_PASSWORDS.PASSWORD123,
        theme: 'system',
        defaultView: 'dashboard',
        defaultClassId: CLASS_IDS.HEART_OF_SERVICE,
        isChurchMember: { value: false, shared: false },
        churchJoinDate: { value: '', shared: false },
        photoUrl: { value: 'https://i.pravatar.cc/150?u=user-leader', shared: true },
        phone: { value: '', shared: false },
        address: { value: '', shared: false },
        birthday: { value: { date: '', showYear: true }, shared: false },
        anniversary: { value: { date: '', showYear: true }, shared: false },
        spouse: { value: '', shared: false },
        children: { value: [], shared: false },
        status: { value: '', shared: true },
        bio: { value: '', shared: false },
        spiritualGifts: { value: [], shared: false },
        areasOfInterest: { value: [], shared: false },
        chatAvailability: 'all',
        employer: { value: '', shared: false },
        jobTitle: { value: '', shared: false },
        employmentStatus: { value: '', shared: false },
        defaultOnlineVisibility: 'visible',
    } as User,
    {
        id: USER_IDS.TREASURER,
        name: 'Class Treasurer',
        email: 'treasurer@example.com',
        password: HASHED_PASSWORDS.PASSWORD123,
        theme: 'system',
        defaultView: 'finance',
        defaultClassId: CLASS_IDS.HEART_OF_SERVICE,
        isChurchMember: { value: false, shared: false },
        churchJoinDate: { value: '', shared: false },
        photoUrl: { value: 'https://i.pravatar.cc/150?u=user-treasurer', shared: true },
        phone: { value: '', shared: false },
        address: { value: '', shared: false },
        birthday: { value: { date: '', showYear: true }, shared: false },
        anniversary: { value: { date: '', showYear: true }, shared: false },
        spouse: { value: '', shared: false },
        children: { value: [], shared: false },
        status: { value: '', shared: true },
        bio: { value: '', shared: false },
        spiritualGifts: { value: [], shared: false },
        areasOfInterest: { value: [], shared: false },
        chatAvailability: 'all',
        employer: { value: '', shared: false },
        jobTitle: { value: '', shared: false },
        employmentStatus: { value: '', shared: false },
        defaultOnlineVisibility: 'visible',
    } as User,
     {
        id: USER_IDS.GLOBAL_ADMIN,
        name: 'Global Admin',
        email: 'global@admin.com',
        password: HASHED_PASSWORDS.PASSWORD123,
        theme: 'dark',
        defaultView: 'dashboard',
        defaultClassId: null,
        isChurchMember: { value: false, shared: false },
        churchJoinDate: { value: '', shared: false },
        photoUrl: { value: 'https://i.pravatar.cc/150?u=global-admin', shared: true },
        phone: { value: '', shared: false },
        address: { value: '', shared: false },
        birthday: { value: { date: '', showYear: true }, shared: false },
        anniversary: { value: { date: '', showYear: true }, shared: false },
        spouse: { value: '', shared: false },
        children: { value: [], shared: false },
        status: { value: '', shared: true },
        bio: { value: '', shared: false },
        spiritualGifts: { value: [], shared: false },
        areasOfInterest: { value: [], shared: false },
        chatAvailability: 'all',
        role: 'global_admin',
        employer: { value: '', shared: false },
        jobTitle: { value: '', shared: false },
        employmentStatus: { value: '', shared: false },
        defaultOnlineVisibility: 'visible',
    } as User,
    {
        id: USER_IDS.RANDY_FRIEND,
        name: 'Randy Friend',
        email: 'randy.friend@gmail.com',
        password: HASHED_PASSWORDS.SERVICE,
        theme: 'system',
        defaultView: 'dashboard',
        defaultClassId: null,
        role: 'global_admin',
        isChurchMember: { value: false, shared: false },
        churchJoinDate: { value: '', shared: false },
        photoUrl: { value: 'https://i.pravatar.cc/150?u=user-randy', shared: true },
        phone: { value: '', shared: false },
        address: { value: '', shared: false },
        birthday: { value: { date: '', showYear: true }, shared: false },
        anniversary: { value: { date: '', showYear: true }, shared: false },
        spouse: { value: '', shared: false },
        children: { value: [], shared: false },
        status: { value: 'Serving the community.', shared: true },
        bio: { value: 'Global administrator for the Community Hub platform.', shared: false },
        spiritualGifts: { value: [], shared: false },
        areasOfInterest: { value: [], shared: false },
        chatAvailability: 'all',
        employer: { value: 'Community Hub Inc.', shared: true },
        jobTitle: { value: 'Platform Administrator', shared: true },
        employmentStatus: { value: 'Full-time', shared: true },
        defaultOnlineVisibility: 'visible',
    } as User,
    {
        id: USER_IDS.SONDRA_FRIEND,
        name: 'Sondra Friend',
        email: 'sondrafriend@att.net',
        password: HASHED_PASSWORDS.SFRIEND,
        theme: 'system',
        defaultView: 'dashboard',
        defaultClassId: CLASS_IDS.HEART_OF_SERVICE,
        isChurchMember: { value: true, shared: true },
        churchJoinDate: { value: '2023-01-01', shared: true },
        photoUrl: { value: 'https://i.pravatar.cc/150?u=user-sondra', shared: true },
        phone: { value: '', shared: false },
        address: { value: '', shared: false },
        birthday: { value: { date: '', showYear: true }, shared: false },
        anniversary: { value: { date: '', showYear: true }, shared: false },
        spouse: { value: '', shared: false },
        children: { value: [], shared: false },
        status: { value: '', shared: true },
        bio: { value: '', shared: false },
        spiritualGifts: { value: [], shared: false },
        areasOfInterest: { value: [], shared: false },
        chatAvailability: 'all',
        employer: { value: '', shared: false },
        jobTitle: { value: '', shared: false },
        employmentStatus: { value: '', shared: false },
        defaultOnlineVisibility: 'visible',
    } as User,
];

const defaultNewsletterContentOptions = {
    upcomingEvents: true,
    activePrayers: true,
    latestNews: true,
    upcomingMilestones: true,
    activeCampaigns: true,
};

const defaultUserNewsletterPrefs: UserNewsletterPreferences = {
    frequency: 'weekly',
    content: defaultNewsletterContentOptions,
};


export const MOCK_CLASSES: ClassInfo[] = [
    {
        id: CLASS_IDS.HEART_OF_SERVICE,
        name: 'Heart of Service',
        typeLabel: 'Class',
        logoUrl: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0icmVkIj48cGF0aCBkPSJNMTIgMjEuMzVsLTEuNDUtMS4zMkM1LjQgMTUuMzYgMiAxMi4yOCAyIDguNSAyIDUuNDIgNC40MiAzIDcuNSAzYzEuNzQgMCAzLjQxLjgxIDQuNSAyLjA5QzEzLjA5IDMuODEgMTQuNzYgMyAxNi41IDMgMTkuNTggMyAyMiA1LjQyIDIyIDguNWMwIDMuNzgtMy40IDYuODYtOC41NSAxMS41NEwxMiAyMS4zNXoiLz48L3N2Zz4=',
        roles: HOS_ROLES,
        billingTypes: ['Annual Dues', 'Event Fee', 'Book Fee', 'Miscellaneous'],
        customLabels: {
          churchInfoSection: 'Church Information',
          isChurchMember: 'Is Church Member?',
          churchJoinDate: 'Church Join Date',
          spiritualGifts: 'Spiritual Gifts',
        },
        newsletterSettings: {
            availableContent: defaultNewsletterContentOptions,
        },
        // Fix: Add 'activeCampaigns' to dashboard settings.
        dashboardSettings: {
            upcomingEvents: { enabled: true, count: 4 },
            activePrayers: { enabled: true, count: 5 },
            latestNews: { enabled: true, count: 2 },
            recentPayouts: { enabled: true, count: 5 },
            upcomingMilestones: { enabled: true, count: 5 },
            activeCampaigns: { enabled: true, count: 3 },
        },
        financialAccounts: [
            { id: ACCOUNT_IDS.GENERAL, name: 'General Fund', isPrimary: true },
            { id: ACCOUNT_IDS.MISSIONS, name: 'Missions Fund', isPrimary: false },
        ]
    },
    {
        id: CLASS_IDS.FAITH_BUILDERS,
        name: 'Faith Builders',
        typeLabel: 'Group',
        logoUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAOEAAADhCAMAAAAJbSJIAAAASFBMVEX///8AAAD8/PwEBAT29vYWFhbk5OQICAjl5eXf398xMTF9fX3Nzc1bW1ugoKCrq6toaGjc3NxJSUnZ2dk8PDxXV1ejo6OysrLAwMBqamobb5HuAAAC50lEQVR4nO3d23KaQBRA0ZJAsFAaCqLe/y1Xa0U2qiJkklObwJz/gC64k50JLhYhAAAAAAAAAAAAAABAupKkXUvSg5KkXUrSpiR5LknmV/2lKclHSa5J8lTyfL3vblJ8l+S/pEslSR+SpG2N952k3UnS90k+SLLeC15/vyR5LkmeS/Jv4pMkuZ+k3Uk+S/JcEq91+H7nKclHSa6maFGSHCdJtyZ5Jen3EnxOkn2SpK9y/S5Jfi95+a5yv8lfS/I/JUl3Jblb8rK7yl3J3yb5kyTfnSTdk+TVb8HnJfmHJP8q+b3kfTxJ3knys2/BJ0n+Msl3J/l3ydv+S/K3bv/fJPl/Jfknyb+T/M234J/k/+T/JfnHkn+T/OVvwY/k/5L8f5L/lvy1D8E/yX+T/E+S/1ny9h2Cf5L/kvyvkv+X/PVnIP8n+T/5L8l/S/7aB2G+20nyfkl+OEn+W/LuHYJ/k/9L8r9K/lny1h2C/3sN/wX53yT/JflL8tceBH8l/yX5/yT/LXnbjoD/Iflvkv+f5P/kL9sR+D/kv/18k/+X/OU3IH8l/yX5/yT/LX/7Cci/wY/kv/19kP+X/OU3IP+G/Hf+fJD/lvy1/4D8G/yX/LV/gPwb/Je8fUfw7/Bf8tYeBO+Of0v+2oPgv+S/5K09CN4d/5a8dWf4t/hvyVt3Bn+L/5K37gy/Fv+XvHVn+Lf4ryVv3Rn+L/5r8tYdgv8W/yVv3SH4r/hvyVt3CP5b/Je8dYfgf8V/y1t3CP4//JcEAAAAAAAAAAAAAADgxyUp2j91p2g/9ad2P06S/25+0f6pT9o/dakn3X/1p2w/9a12P/Wvdr/1qXa/9at2v/Wrdr/1q3a/9at2v/Wrdr/1q3a/9at2v/Wrdr/1q3a/9at2v/Wrdr/1q3a/9at2v/WbMgH/AWYgHyvQZMP4AAAAAElFTkSuQmCC',
        roles: FB_ROLES,
        billingTypes: ['Membership Fee', 'Activity Fee'],
        customLabels: {
          churchInfoSection: 'Organization Details',
          isChurchMember: 'Is a Registered Member?',
          churchJoinDate: 'Date Joined Organization',
          spiritualGifts: 'Skills & Talents',
        },
        newsletterSettings: {
            availableContent: { ...defaultNewsletterContentOptions, activeCampaigns: false, upcomingMilestones: false },
        },
        // Fix: Add 'activeCampaigns' to dashboard settings.
        dashboardSettings: {
            upcomingEvents: { enabled: true, count: 3 },
            activePrayers: { enabled: true, count: 3 },
            latestNews: { enabled: true, count: 1 },
            recentPayouts: { enabled: false, count: 5 },
            upcomingMilestones: { enabled: true, count: 3 },
            activeCampaigns: { enabled: true, count: 2 },
        },
        financialAccounts: []
    }
];

export const MOCK_MEMBERSHIPS: Membership[] = [
    { userId: USER_IDS.JOHN_DOE, classId: CLASS_IDS.HEART_OF_SERVICE, roleId: ROLE_IDS.HOS_MEMBER, active: true, classJoinDate: { value: '2019-01-10', shared: true }, newsletterPreferences: defaultUserNewsletterPrefs},
    { userId: USER_IDS.JOHN_DOE, classId: CLASS_IDS.FAITH_BUILDERS, roleId: ROLE_IDS.FB_MEMBER, active: true, classJoinDate: { value: '2021-05-15', shared: true }, newsletterPreferences: defaultUserNewsletterPrefs},
    { userId: USER_IDS.JANE_SMITH, classId: CLASS_IDS.HEART_OF_SERVICE, roleId: ROLE_IDS.HOS_MEMBER, active: true, classJoinDate: { value: '2020-01-20', shared: true }, newsletterPreferences: {...defaultUserNewsletterPrefs, frequency: 'daily'} },
    { userId: USER_IDS.PETER_JONES, classId: CLASS_IDS.HEART_OF_SERVICE, roleId: ROLE_IDS.HOS_MEMBER, active: true, classJoinDate: { value: '2022-08-01', shared: true }, newsletterPreferences: {...defaultUserNewsletterPrefs, frequency: 'none'}},
    { userId: USER_IDS.MARY_WILLIAMS, classId: CLASS_IDS.HEART_OF_SERVICE, roleId: ROLE_IDS.HOS_MODERATOR, active: true, classJoinDate: { value: '2019-02-14', shared: true }, newsletterPreferences: defaultUserNewsletterPrefs},
    { userId: USER_IDS.ADMIN, classId: CLASS_IDS.HEART_OF_SERVICE, roleId: ROLE_IDS.HOS_ADMIN, active: true, classJoinDate: { value: '2019-01-01', shared: true }, newsletterPreferences: defaultUserNewsletterPrefs},
    { userId: USER_IDS.LEADER, classId: CLASS_IDS.HEART_OF_SERVICE, roleId: ROLE_IDS.HOS_LEADER, active: true, classJoinDate: { value: '2019-01-01', shared: true }, newsletterPreferences: defaultUserNewsletterPrefs},
    { userId: USER_IDS.TREASURER, classId: CLASS_IDS.HEART_OF_SERVICE, roleId: ROLE_IDS.HOS_TREASURER, active: true, classJoinDate: { value: '2019-01-01', shared: true }, newsletterPreferences: defaultUserNewsletterPrefs},
    { userId: USER_IDS.SONDRA_FRIEND, classId: CLASS_IDS.HEART_OF_SERVICE, roleId: ROLE_IDS.HOS_LEADER_TREASURER, active: true, classJoinDate: { value: '2023-10-15', shared: true }, newsletterPreferences: defaultUserNewsletterPrefs},
];

const threeDaysAgo = new Date(); threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
const twoDaysAgo = new Date(); twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);
const nextWeek = new Date(); nextWeek.setDate(nextWeek.getDate() + 7);
const nextMonth = new Date(); nextMonth.setMonth(nextMonth.getMonth() + 1);

export const MOCK_PRAYER_REQUESTS: Record<string, PrayerRequest[]> = {
    [CLASS_IDS.HEART_OF_SERVICE]: [
        {
            id: 'pr-1',
            submittedBy: USER_IDS.MARY_WILLIAMS,
            title: 'Healing for Mom',
            isPraise: false,
            request: 'Please pray for my mom, she is having surgery next week and we are praying for a successful procedure and quick recovery.',
            status: PrayerStatus.Ongoing,
            createdAt: threeDaysAgo.toISOString(),
            emotes: [
                { userId: USER_IDS.JOHN_DOE, emote: '🙏' },
                { userId: USER_IDS.JANE_SMITH, emote: '❤️' },
            ],
            prayingUsers: [USER_IDS.JOHN_DOE, USER_IDS.JANE_SMITH, USER_IDS.PETER_JONES],
            isUrgent: true,
        },
        {
            id: 'pr-2',
            submittedBy: USER_IDS.PETER_JONES,
            title: 'New Job Opportunity',
            isPraise: false,
            request: "I have a final interview for a new job on Friday. Praying for wisdom and peace, and that God's will be done.",
            status: PrayerStatus.Active,
            createdAt: new Date().toISOString(),
            emotes: [],
            prayingUsers: [],
            isUrgent: false,
        },
        {
            id: 'pr-3',
            submittedBy: USER_IDS.MARY_WILLIAMS,
            title: 'Amazing healing for mom!',
            isPraise: true,
            request: "She is recovering so well, thank you Lord!",
            status: PrayerStatus.Closed,
            createdAt: new Date().toISOString(),
            emotes: [
                 { userId: USER_IDS.JOHN_DOE, emote: '🙌' },
                 { userId: USER_IDS.JANE_SMITH, emote: '❤️' },
            ],
            prayingUsers: [],
            linkedPrayerId: 'pr-1',
            isUrgent: false,
        },
    ]
};

export const MOCK_EVENTS: Record<string, Event[]> = {
    [CLASS_IDS.HEART_OF_SERVICE]: [
        {
            id: 'evt-1',
            title: 'Class Potluck & Game Night',
            description: 'Join us for a night of food, fellowship, and fun! Bring your favorite dish to share and your most competitive spirit for game night.',
            date: nextWeek.toISOString(),
            attendees: [USER_IDS.JOHN_DOE, USER_IDS.JANE_SMITH, USER_IDS.MARY_WILLIAMS],
            foodList: [
                { item: 'Fried Chicken', broughtBy: USER_IDS.JOHN_DOE },
                { item: 'Potato Salad', broughtBy: USER_IDS.MARY_WILLIAMS },
                { item: 'Brownies', broughtBy: null },
            ],
            eventType: 'class',
            photoUrl: 'https://images.unsplash.com/photo-1543363363-6dbd3125fb6d?q=80&w=2070&auto=format&fit=crop',
        },
        {
            id: 'evt-2',
            title: 'Community Park Cleanup',
            description: 'Let\'s be the hands and feet of Jesus by serving our community. We will be meeting at Central Park to help with trash pickup and light landscaping.',
            date: nextMonth.toISOString(),
            attendees: [USER_IDS.PETER_JONES],
            foodList: [],
            eventType: 'special',
            photoUrl: 'https://images.unsplash.com/photo-1618641151699-90686153702b?q=80&w=2070&auto=format&fit=crop',
        }
    ]
};

export const MOCK_CHAT_MESSAGES: Record<string, ChatMessage[]> = {
    [CLASS_IDS.HEART_OF_SERVICE]: [
        { id: 'msg-1', conversationId: 'group-all', senderId: USER_IDS.LEADER, message: 'Welcome to the class chat everyone!', timestamp: twoDaysAgo.toISOString() },
        { id: 'msg-2', conversationId: 'group-all', senderId: USER_IDS.JANE_SMITH, message: 'Excited to be here!', timestamp: twoDaysAgo.toISOString() },
        { id: 'msg-3', conversationId: getIndividualConversationId(USER_IDS.ADMIN, USER_IDS.LEADER), senderId: USER_IDS.ADMIN, message: 'We need to plan the next leadership meeting.', timestamp: new Date().toISOString() }
    ]
};
function getIndividualConversationId(arg0: string, arg1: string): string {
    return [arg0, arg1].sort().join('_');
}

export const MOCK_ATTENDANCE_RECORDS: Record<string, AttendanceRecord[]> = {
    [CLASS_IDS.HEART_OF_SERVICE]: [
        { 
            id: 'att-1', 
            date: nextWeek.toISOString(), 
            title: 'Sunday Class', 
            presentMembers: [USER_IDS.JOHN_DOE, USER_IDS.JANE_SMITH, USER_IDS.ADMIN, USER_IDS.LEADER], 
            guests: ['Timmy'], 
            eventType: 'class' 
        }
    ]
};
export const MOCK_FINANCIAL_RECORDS: Record<string, FinancialRecord[]> = {
    [CLASS_IDS.HEART_OF_SERVICE]: [
        { id: 'fin-1', accountId: ACCOUNT_IDS.GENERAL, type: 'donation', date: '2023-10-01', title: 'Weekly Offering', amount: 250.00 },
        { id: 'fin-2', accountId: ACCOUNT_IDS.GENERAL, type: 'expense', date: '2023-10-05', title: 'Sunday School Supplies', amount: 45.50 },
        { id: 'fin-3', accountId: ACCOUNT_IDS.MISSIONS, type: 'donation', date: '2023-10-08', title: 'Missions Fund Drive', amount: 500.00 },
    ]
};
export const MOCK_NEWS: Record<string, NewsArticle[]> = {
    [CLASS_IDS.HEART_OF_SERVICE]: [
        { id: 'news-1', authorId: USER_IDS.LEADER, title: 'Welcome to our new Community Hub!', content: 'We are thrilled to launch this new platform to help our class stay connected and organized. Please take some time to explore the different features and update your profile!', createdAt: '2023-10-10T10:00:00Z', isPinned: true },
        { id: 'news-2', authorId: USER_IDS.TREASURER, title: 'Missions Fund Update', content: 'Thank you for your generous donations! We have raised $500 so far for our fall missions trip.', createdAt: '2023-10-09T14:00:00Z', isPinned: false },
    ]
};
export const MOCK_RECIPES: Record<string, Recipe[]> = {
    [CLASS_IDS.HEART_OF_SERVICE]: [
        {
            id: 'recipe-1',
            authorId: USER_IDS.JANE_SMITH,
            title: 'Jane\'s Famous Chocolate Chip Cookies',
            description: 'The best cookies you will ever taste! Perfect for potlucks and bake sales.',
            photoUrl: 'https://images.unsplash.com/photo-1595814494114-9080aca53139?q=80&w=1974&auto=format&fit=crop',
            ingredients: ['2 1/4 cups all-purpose flour', '1 tsp baking soda', '1/2 tsp salt', '1 cup unsalted butter, softened', '3/4 cup granulated sugar', '3/4 cup packed brown sugar', '2 large eggs', '2 tsp vanilla extract', '2 cups semi-sweet chocolate chips'],
            instructions: '1. Preheat oven to 375°F (190°C).\n2. Whisk together flour, baking soda, and salt.\n3. In a separate bowl, cream together butter and sugars until light and fluffy.\n4. Beat in eggs one at a time, then stir in vanilla.\n5. Gradually blend in the dry ingredients.\n6. Stir in chocolate chips.\n7. Drop by rounded tablespoon onto ungreased baking sheets.\n8. Bake for 9 to 11 minutes or until golden brown. Cool on baking sheets for a few minutes before transferring to wire racks to cool completely.',
            prepTime: '15 mins',
            cookTime: '10 mins',
            servings: '4 dozen',
            createdAt: '2023-10-11T11:00:00Z',
            tags: ['Dessert', 'Baking', 'Potluck Favorite'],
        },
         {
            id: 'recipe-2',
            authorId: USER_IDS.JOHN_DOE,
            title: 'Hearty Beef Stew',
            description: 'A warm and comforting stew, perfect for a cold day. Slow-cooked to perfection.',
            photoUrl: 'https://images.unsplash.com/photo-1556909172-6ab63f18fd12?q=80&w=2070&auto=format&fit=crop',
            ingredients: ['2 lbs beef stew meat, cubed', '1/4 cup all-purpose flour', '1/2 tsp salt', '1/2 tsp black pepper', '2 tbsp olive oil', '1 large onion, chopped', '2 carrots, chopped', '2 celery stalks, chopped', '4 cups beef broth', '1 tbsp tomato paste', '1 tsp dried thyme', '2 bay leaves', '1 lb potatoes, peeled and cubed'],
            instructions: '1. In a large bowl, combine flour, salt, and pepper. Add beef and toss to coat.\n2. In a large pot or Dutch oven, heat oil over medium-high heat. Brown the beef in batches and set aside.\n3. Add onion, carrots, and celery to the pot. Cook until softened, about 5 minutes.\n4. Stir in tomato paste and cook for 1 minute.\n5. Return beef to the pot. Add beef broth, thyme, and bay leaves. Bring to a simmer.\n6. Reduce heat, cover, and cook for 1.5 hours.\n7. Add potatoes and simmer for another 30-45 minutes, or until beef and potatoes are tender.\n8. Remove bay leaves before serving.',
            prepTime: '20 mins',
            cookTime: '2 hrs 15 mins',
            servings: '6-8',
            createdAt: '2023-10-12T15:00:00Z',
            tags: ['Main Course', 'Beef', 'Slow Cooker Friendly'],
        },
    ]
};

// Fix: Add and export mock campaigns and transactions data.
export const MOCK_CAMPAIGNS: Record<string, Campaign[]> = {
    [CLASS_IDS.HEART_OF_SERVICE]: [
        {
            id: CAMPAIGN_IDS.FALL_FESTIVAL,
            title: 'Annual Fall Festival Fundraiser',
            description: 'Raising funds to support our community outreach programs during the fall festival. Every dollar helps us provide games, food, and fun for local families.',
            goalAmount: 2000,
            goalUnitLabel: '$',
            startDate: '2023-09-01',
            endDate: '2023-10-31',
        },
        {
            id: CAMPAIGN_IDS.YOUTH_TRIP,
            title: 'Youth Mission Trip to Mexico',
            description: 'Help our youth group travel to Mexico to build homes for families in need. We are collecting both monetary donations and supplies.',
            goalAmount: 5000,
            goalUnitLabel: '$',
            startDate: '2023-10-01',
            endDate: '2024-03-31',
        },
    ]
};

export const MOCK_CAMPAIGN_TRANSACTIONS: Record<string, CampaignTransaction[]> = {
    [CLASS_IDS.HEART_OF_SERVICE]: [
        { id: 'ct-1', campaignId: CAMPAIGN_IDS.FALL_FESTIVAL, type: 'donation', title: 'John Doe', date: '2023-09-15', amount: 100 },
        { id: 'ct-2', campaignId: CAMPAIGN_IDS.FALL_FESTIVAL, type: 'donation', title: 'Jane Smith', date: '2023-09-20', amount: 50 },
        { id: 'ct-3', campaignId: CAMPAIGN_IDS.FALL_FESTIVAL, type: 'expense', title: 'Bouncy House Rental', date: '2023-10-01', amount: 300 },
        { id: 'ct-4', campaignId: CAMPAIGN_IDS.YOUTH_TRIP, type: 'donation', title: 'Anonymous Donor', date: '2023-10-05', amount: 1000 },
        { id: 'ct-5', campaignId: CAMPAIGN_IDS.YOUTH_TRIP, type: 'donation', title: 'Mary Williams', date: '2023-10-10', amount: 75 },
    ]
};

export const MOCK_BILLING_RECORDS: Record<string, BillingRecord[]> = {
    [CLASS_IDS.HEART_OF_SERVICE]: [
        { id: 'bill-1', userId: USER_IDS.JOHN_DOE, title: '2024 Annual Dues', type: 'Annual Dues', amount: 50, date: '2024-01-01', dueDate: '2024-01-31' },
        { id: 'bill-2', userId: USER_IDS.JANE_SMITH, title: '2024 Annual Dues', type: 'Annual Dues', amount: 50, date: '2024-01-01', dueDate: '2024-01-31' },
        { id: 'bill-3', userId: USER_IDS.JANE_SMITH, title: 'Fall Retreat Fee', type: 'Event Fee', amount: 75, date: '2023-09-15', dueDate: '2023-10-01' },
    ]
};

export const MOCK_PAYMENT_RECORDS: Record<string, PaymentRecord[]> = {
    [CLASS_IDS.HEART_OF_SERVICE]: [
        { id: 'pay-1', userId: USER_IDS.JANE_SMITH, amount: 75, date: '2023-09-20', method: 'Check', notes: 'Check #123' },
        { id: 'pay-2', userId: USER_IDS.JOHN_DOE, amount: 25, date: '2024-01-10', method: 'Cash' },
    ]
};