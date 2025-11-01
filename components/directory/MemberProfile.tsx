import React, { useState, useEffect, useRef, useMemo } from 'react';
import { User, PrivacySetting, ClassMember, Theme, View, DateWithYearPreference, Role, NewsletterFrequency } from '../../types';
import { useAppContext, useTheme } from '../../data';
import { Button, Card, Input, Toggle, Select, Textarea, CameraIcon, Modal, KeyIcon } from '../../components';

interface MemberProfileProps {
    user: ClassMember;
    onBack: () => void;
    isCurrentUserProfile?: boolean;
    isAdminEditMode?: boolean;
}

const calculateAgeOrYears = (dateString: string): number | null => {
    if (!dateString) return null;
    const [year, month, day] = dateString.split('-').map(Number);
    const birthDate = new Date(year, month - 1, day);

    if (isNaN(birthDate.getTime())) return null;
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
        age--;
    }
    return age;
};

const PrivacyFieldDisplay: React.FC<{
    label: string,
    setting: PrivacySetting<any>,
    canViewPrivate: boolean
    renderDisplay: (value: any) => React.ReactNode;
}> = ({ label, setting, canViewPrivate, renderDisplay }) => {
     if (!setting.shared && !canViewPrivate) {
         return null; // Don't show the field at all if private and no permission
     }
    const hasValue = setting.value && (Array.isArray(setting.value) ? setting.value.length > 0 : true);

    return (
         <div className="py-4 border-b dark:border-slate-700 last:border-b-0">
            <h4 className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</h4>
            { (setting.shared || canViewPrivate) && hasValue
                ? renderDisplay(setting.value)
                : <p className="text-slate-400 dark:text-slate-500 italic mt-1">Not shared or not provided.</p>
            }
        </div>
    )
}

const AdminResetPasswordModal: React.FC<{ user: ClassMember, onClose: () => void }> = ({ user, onClose }) => {
    const { updatePassword } = useAppContext();
    const [newPassword, setNewPassword] = useState('');

    const handleReset = () => {
        if (newPassword.trim().length < 6) {
            alert("Password must be at least 6 characters long.");
            return;
        }
        updatePassword(user.id, newPassword.trim());
        alert(`Password for ${user.name} has been reset.`);
        onClose();
    };

    return (
        <div className="space-y-4">
            <p className="text-sm text-slate-600 dark:text-slate-300">
                Enter a new temporary password for <strong>{user.name}</strong>. They will be required to use this password to log in next time.
            </p>
            <Input 
                label="New Temporary Password" 
                type="text" 
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
            />
             <p className="text-xs text-slate-500 mt-1">Users should be encouraged to change this temporary password upon their next login.</p>
             <div className="pt-4 flex justify-end space-x-2">
                 <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
                 <Button onClick={handleReset}>Reset Password</Button>
             </div>
        </div>
    );
};

const UserChangePasswordModal: React.FC<{ user: ClassMember, onClose: () => void }> = ({ user, onClose }) => {
    const { changeOwnPassword } = useAppContext();
    const [oldPassword, setOldPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');

    const handleChangePassword = () => {
        setError('');
        if (newPassword.length < 6) {
            setError("New password must be at least 6 characters long.");
            return;
        }
        if (newPassword !== confirmPassword) {
            setError("New passwords do not match.");
            return;
        }
        if (!changeOwnPassword(user.id, oldPassword, newPassword)) {
            setError("Your current password was incorrect.");
        } else {
            alert("Password changed successfully.");
            onClose();
        }
    };

    return (
        <div className="space-y-4">
            <Input label="Current Password" type="password" value={oldPassword} onChange={e => setOldPassword(e.target.value)} />
            <Input label="New Password" type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} />
            <Input label="Confirm New Password" type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} />
            {error && <p className="text-sm text-red-500">{error}</p>}
             <div className="pt-4 flex justify-end space-x-2">
                 <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
                 <Button onClick={handleChangePassword}>Change Password</Button>
             </div>
        </div>
    );
};

export const MemberProfile: React.FC<MemberProfileProps> = ({ user, onBack, isCurrentUserProfile, isAdminEditMode }) => {
    const { updateMember, currentUser, currentClassInfo, isUserOnline, hasPermission, billingRecords, paymentRecords, classes } = useAppContext();
    const { setTheme, userTheme } = useTheme();

    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState<ClassMember>(user);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
    const [isResetPasswordModalOpen, setIsResetPasswordModalOpen] = useState(false);

    useEffect(() => {
        setFormData(user);
    }, [user]);

    // Fix: Changed field type from `keyof User` to `keyof ClassMember` to allow updating fields like 'active' and 'role' which are specific to ClassMember.
    const handleInputChange = (field: keyof ClassMember, value: any) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const handlePrivacyChange = (field: keyof User | keyof ClassMember, subField: 'value' | 'shared' | 'showYear', value: any) => {
        setFormData(prev => {
            const currentSetting = prev[field as keyof typeof prev] as any;
            
            // Handle DateWithYearPreference nested structure
            if (subField === 'showYear') {
                return {
                    ...prev,
                    [field]: {
                        ...currentSetting,
                        value: {
                            ...currentSetting.value,
                            showYear: value
                        }
                    }
                };
            }
             // Handle simple value update for DateWithYearPreference
            if ((field === 'birthday' || field === 'anniversary') && subField === 'value') {
                 return {
                    ...prev,
                    [field]: {
                        ...currentSetting,
                        value: {
                            ...currentSetting.value,
                            date: value
                        }
                    }
                };
            }

            return {
                ...prev,
                [field]: {
                    ...currentSetting,
                    [subField]: value
                }
            };
        });
    };
    
    const handleNewsletterPreferenceChange = (
      field: 'frequency' | keyof typeof formData.newsletterPreferences.content,
      value: any
    ) => {
        setFormData(prev => ({
            ...prev,
            newsletterPreferences: {
                ...prev.newsletterPreferences,
                ...(field === 'frequency' 
                    ? { frequency: value }
                    : { content: { ...prev.newsletterPreferences.content, [field]: value } }
                )
            }
        }));
    };

    const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                handlePrivacyChange('photoUrl', 'value', reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };
    
    const handleSave = () => {
        const { role, active, classJoinDate, ...userData } = formData;
        const payload = {
            ...userData,
            roleId: role.id,
            active,
            classJoinDate,
            newsletterPreferences: formData.newsletterPreferences,
        };
        updateMember(payload);
        setIsEditing(false);
    };

    const canEditProfile = isCurrentUserProfile || isAdminEditMode;
    const canViewPrivateInfo = isCurrentUserProfile || hasPermission('directory', 'view');
    const canViewBilling = isCurrentUserProfile || hasPermission('billing', 'view');
    const online = isUserOnline(user.id);
    const customLabels = currentClassInfo?.customLabels;

    const userBalance = useMemo(() => {
        const totalBilled = billingRecords
            .filter(b => b.userId === user.id)
            .reduce((sum, b) => sum + b.amount, 0);
        const totalPaid = paymentRecords
            .filter(p => p.userId === user.id)
            .reduce((sum, p) => sum + p.amount, 0);
        return totalBilled - totalPaid;
    }, [billingRecords, paymentRecords, user.id]);

    const renderDisplayValue = (value: any) => <p className="text-slate-800 dark:text-slate-100 mt-1">{value}</p>;
    
    const allViews = useMemo(() => [
        'dashboard', 'directory', 'events', 'prayer', 'chat', 'admin', 'profile', 
        'attendance', 'finance', 'news', 'recipes', 'settings', 'campaigns', 'billing'
    ].filter(v => hasPermission(v as keyof Role['permissions'], 'view')), [hasPermission]);


    if (!isEditing) {
        return (
            <div>
                 {!isCurrentUserProfile && <Button onClick={onBack} variant="secondary" className="mb-4">Back</Button>}
                 <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-1">
                        <Card className="p-6 text-center">
                            <div className="relative w-32 h-32 mx-auto">
                                <img src={user.photoUrl.value} alt={user.name} className="w-32 h-32 rounded-full" />
                                {online && <span className="absolute bottom-2 right-2 block h-6 w-6 rounded-full bg-green-500 ring-4 ring-white dark:ring-slate-800" title="Online"></span>}
                            </div>
                            <h2 className="text-3xl font-bold text-slate-800 dark:text-slate-100 mt-4">{user.name}</h2>
                            <p className="text-slate-500 dark:text-slate-400">{user.role.name}</p>
                            {user.status.shared && user.status.value && <p className="mt-2 text-slate-600 dark:text-slate-300 italic">"{user.status.value}"</p>}
                             {canViewBilling && (
                                <div className={`mt-4 p-2 rounded-lg inline-block ${userBalance > 0 ? 'bg-red-100 dark:bg-red-900/50' : 'bg-green-100 dark:bg-green-900/50'}`}>
                                    <span className="text-sm font-medium text-slate-600 dark:text-slate-300">Current Balance: </span>
                                    <span className={`font-bold ${userBalance > 0 ? 'text-red-800 dark:text-red-200' : 'text-green-800 dark:text-green-200'}`}>
                                        ${userBalance.toFixed(2)}
                                    </span>
                                </div>
                            )}
                            <div className="mt-6 flex flex-wrap justify-center gap-2">
                                {canEditProfile && <Button onClick={() => setIsEditing(true)}>Edit Profile</Button>}
                                {isAdminEditMode && <Button variant="secondary" onClick={() => setIsResetPasswordModalOpen(true)}><KeyIcon className="w-4 h-4 mr-2"/>Reset Password</Button>}
                                {isCurrentUserProfile && <Button variant="secondary" onClick={() => setIsPasswordModalOpen(true)}><KeyIcon className="w-4 h-4 mr-2"/>Change Password</Button>}
                            </div>
                        </Card>
                        {user.bio.shared && user.bio.value && (
                             <Card className="p-6 mt-6">
                                <h3 className="font-semibold text-lg mb-2 text-slate-800 dark:text-slate-100">Bio</h3>
                                <p className="text-slate-600 dark:text-slate-300 whitespace-pre-wrap">{user.bio.value}</p>
                             </Card>
                        )}
                    </div>
                    <div className="lg:col-span-2">
                        <Card className="p-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6">
                                <PrivacyFieldDisplay label="Phone" setting={user.phone} canViewPrivate={canViewPrivateInfo} renderDisplay={v => <a href={`tel:${v}`} className="text-primary-600 hover:underline mt-1 block">{v}</a>} />
                                <PrivacyFieldDisplay label="Email" setting={{value: user.email, shared: true}} canViewPrivate={canViewPrivateInfo} renderDisplay={v => <a href={`mailto:${v}`} className="text-primary-600 hover:underline mt-1 block">{v}</a>} />
                                <PrivacyFieldDisplay label="Address" setting={user.address} canViewPrivate={canViewPrivateInfo} renderDisplay={v => renderDisplayValue(v)} />
                                <PrivacyFieldDisplay label="Birthday" setting={user.birthday} canViewPrivate={canViewPrivateInfo} renderDisplay={(v: DateWithYearPreference) => {
                                    const age = v.showYear ? calculateAgeOrYears(v.date) : null;
                                    const date = new Date(`${v.date}T12:00:00`);
                                    return renderDisplayValue(`${date.toLocaleDateString(undefined, { month: 'long', day: 'numeric'})}${age ? ` (${age})` : ''}`);
                                }} />

                                <PrivacyFieldDisplay label="Spouse" setting={user.spouse} canViewPrivate={canViewPrivateInfo} renderDisplay={v => renderDisplayValue(v)} />
                                <PrivacyFieldDisplay label="Anniversary" setting={user.anniversary} canViewPrivate={canViewPrivateInfo} renderDisplay={(v: DateWithYearPreference) => {
                                    const years = v.showYear ? calculateAgeOrYears(v.date) : null;
                                    const date = new Date(`${v.date}T12:00:00`);
                                    return renderDisplayValue(`${date.toLocaleDateString(undefined, { month: 'long', day: 'numeric'})}${years ? ` (${years} years)` : ''}`);
                                }} />
                                <PrivacyFieldDisplay label="Children" setting={user.children} canViewPrivate={canViewPrivateInfo} renderDisplay={(v: string[]) => <p className="text-slate-800 dark:text-slate-100 mt-1">{v.join(', ')}</p>} />
                            </div>
                        </Card>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                            <Card className="p-6">
                                 <h3 className="font-semibold text-lg mb-2 text-slate-800 dark:text-slate-100">{customLabels?.churchInfoSection || 'Church Information'}</h3>
                                <PrivacyFieldDisplay label={customLabels?.isChurchMember || 'Is Church Member?'} setting={user.isChurchMember} canViewPrivate={canViewPrivateInfo} renderDisplay={v => renderDisplayValue(v ? 'Yes' : 'No')} />
                                <PrivacyFieldDisplay label={customLabels?.churchJoinDate || 'Church Join Date'} setting={user.churchJoinDate} canViewPrivate={canViewPrivateInfo} renderDisplay={v => renderDisplayValue(new Date(`${v}T12:00:00`).toLocaleDateString())} />
                                <PrivacyFieldDisplay label={`${currentClassInfo?.typeLabel} Join Date`} setting={user.classJoinDate} canViewPrivate={canViewPrivateInfo} renderDisplay={v => renderDisplayValue(new Date(`${v}T12:00:00`).toLocaleDateString())} />
                                <PrivacyFieldDisplay label={customLabels?.spiritualGifts || 'Spiritual Gifts'} setting={user.spiritualGifts} canViewPrivate={canViewPrivateInfo} renderDisplay={(v: string[]) => <p className="text-slate-800 dark:text-slate-100 mt-1">{v.join(', ')}</p>} />
                                <PrivacyFieldDisplay label="Areas of Interest" setting={user.areasOfInterest} canViewPrivate={canViewPrivateInfo} renderDisplay={(v: string[]) => <p className="text-slate-800 dark:text-slate-100 mt-1">{v.join(', ')}</p>} />
                            </Card>
                             <Card className="p-6">
                                 <h3 className="font-semibold text-lg mb-2 text-slate-800 dark:text-slate-100">Professional</h3>
                                <PrivacyFieldDisplay label="Employer" setting={user.employer} canViewPrivate={canViewPrivateInfo} renderDisplay={v => renderDisplayValue(v)} />
                                <PrivacyFieldDisplay label="Job Title" setting={user.jobTitle} canViewPrivate={canViewPrivateInfo} renderDisplay={v => renderDisplayValue(v)} />
                                <PrivacyFieldDisplay label="Employment Status" setting={user.employmentStatus} canViewPrivate={canViewPrivateInfo} renderDisplay={v => renderDisplayValue(v)} />
                            </Card>
                        </div>
                    </div>
                 </div>
                 <Modal isOpen={isResetPasswordModalOpen} onClose={() => setIsResetPasswordModalOpen(false)} title="Reset Password">
                     <AdminResetPasswordModal user={user} onClose={() => setIsResetPasswordModalOpen(false)} />
                 </Modal>
                 <Modal isOpen={isPasswordModalOpen} onClose={() => setIsPasswordModalOpen(false)} title="Change Your Password">
                    <UserChangePasswordModal user={user} onClose={() => setIsPasswordModalOpen(false)} />
                 </Modal>
            </div>
        );
    }
    
    // Edit mode
    const PrivacyInputWrapper: React.FC<{label: string, field: keyof User | keyof ClassMember, children: React.ReactNode}> = ({label, field, children}) => (
        <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{label}</label>
            <div className="flex items-center space-x-4">
                <div className="flex-grow">{children}</div>
                <Toggle checked={(formData[field as keyof typeof formData] as any).shared} onChange={checked => handlePrivacyChange(field, 'shared', checked)} label="Share"/>
            </div>
        </div>
    );
    
    return (
        <div>
            <div className="flex justify-between items-center mb-4">
                 <Button onClick={() => setIsEditing(false)} variant="secondary">Cancel</Button>
                 <Button onClick={handleSave}>Save Changes</Button>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-1 space-y-6">
                    <Card className="p-6">
                        <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-200 mb-4 border-b pb-2 dark:border-slate-700">Profile Picture</h3>
                        <div className="flex flex-col items-center space-y-4">
                            <img src={formData.photoUrl.value} alt={formData.name} className="w-32 h-32 rounded-full" />
                            <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" ref={fileInputRef}/>
                            <Button type="button" variant="secondary" onClick={() => fileInputRef.current?.click()}><CameraIcon className="w-4 h-4 mr-2"/>Upload Photo</Button>
                            <Toggle checked={formData.photoUrl.shared} onChange={checked => handlePrivacyChange('photoUrl', 'shared', checked)} label="Share Photo"/>
                        </div>
                    </Card>
                    {isAdminEditMode && (
                        <Card className="p-6">
                            <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-200 mb-4 border-b pb-2 dark:border-slate-700">Admin Settings</h3>
                            <div className="space-y-4">
                                <Select label="Role" value={formData.role.id} onChange={e => handleInputChange('role', currentClassInfo!.roles.find(r => r.id === e.target.value)!)}>
                                    {currentClassInfo?.roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                                </Select>
                                <Toggle checked={formData.active} onChange={checked => handleInputChange('active', checked)} label="Account Active"/>
                            </div>
                        </Card>
                    )}
                </div>
                <div className="lg:col-span-2 space-y-6">
                    <Card className="p-6">
                        <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-200 mb-4 border-b pb-2 dark:border-slate-700">Personal Information</h3>
                        <div className="space-y-4">
                            <Input label="Full Name" value={formData.name} onChange={e => handleInputChange('name', e.target.value)} />
                            {isAdminEditMode && <Input label="Email" value={formData.email} onChange={e => handleInputChange('email', e.target.value)} />}
                             <PrivacyInputWrapper label="Status Message" field="status">
                                <Input value={formData.status.value} onChange={e => handlePrivacyChange('status', 'value', e.target.value)} />
                             </PrivacyInputWrapper>
                             <PrivacyInputWrapper label="Bio" field="bio">
                                <Textarea value={formData.bio.value} onChange={e => handlePrivacyChange('bio', 'value', e.target.value)} rows={4}/>
                             </PrivacyInputWrapper>
                            <PrivacyInputWrapper label="Phone" field="phone">
                                <Input type="tel" value={formData.phone.value} onChange={e => handlePrivacyChange('phone', 'value', e.target.value)} />
                             </PrivacyInputWrapper>
                             <PrivacyInputWrapper label="Address" field="address">
                                <Textarea value={formData.address.value} onChange={e => handlePrivacyChange('address', 'value', e.target.value)} rows={2} />
                             </PrivacyInputWrapper>
                             <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Birthday</label>
                                <div className="flex items-center space-x-4">
                                    <Input type="date" className="flex-grow" value={formData.birthday.value.date} onChange={e => handlePrivacyChange('birthday', 'value', e.target.value)} />
                                    <Toggle checked={formData.birthday.value.showYear} onChange={checked => handlePrivacyChange('birthday', 'showYear', checked)} label="Show Year"/>
                                    <Toggle checked={formData.birthday.shared} onChange={checked => handlePrivacyChange('birthday', 'shared', checked)} label="Share"/>
                                </div>
                            </div>
                        </div>
                    </Card>
                     <Card className="p-6">
                        <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-200 mb-4 border-b pb-2 dark:border-slate-700">Family Information</h3>
                         <div className="space-y-4">
                            <PrivacyInputWrapper label="Spouse" field="spouse">
                                <Input value={formData.spouse.value} onChange={e => handlePrivacyChange('spouse', 'value', e.target.value)} />
                             </PrivacyInputWrapper>
                             <PrivacyInputWrapper label="Children (one per line)" field="children">
                                <Textarea value={formData.children.value.join('\n')} onChange={e => handlePrivacyChange('children', 'value', e.target.value.split('\n'))} rows={3} />
                             </PrivacyInputWrapper>
                              <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Anniversary</label>
                                <div className="flex items-center space-x-4">
                                    <Input type="date" className="flex-grow" value={formData.anniversary.value.date} onChange={e => handlePrivacyChange('anniversary', 'value', e.target.value)} />
                                    <Toggle checked={formData.anniversary.value.showYear} onChange={checked => handlePrivacyChange('anniversary', 'showYear', checked)} label="Show Year"/>
                                    <Toggle checked={formData.anniversary.shared} onChange={checked => handlePrivacyChange('anniversary', 'shared', checked)} label="Share"/>
                                </div>
                            </div>
                         </div>
                    </Card>
                     <Card className="p-6">
                        <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-200 mb-4 border-b pb-2 dark:border-slate-700">{customLabels?.churchInfoSection || 'Church Information'}</h3>
                        <div className="space-y-4">
                            <PrivacyInputWrapper label={customLabels?.isChurchMember || 'Is Church Member?'} field="isChurchMember">
                                 <Toggle checked={formData.isChurchMember.value} onChange={checked => handlePrivacyChange('isChurchMember', 'value', checked)} label={formData.isChurchMember.value ? "Yes" : "No"}/>
                            </PrivacyInputWrapper>
                             <PrivacyInputWrapper label={customLabels?.churchJoinDate || 'Church Join Date'} field="churchJoinDate">
                                 <Input type="date" value={formData.churchJoinDate.value} onChange={e => handlePrivacyChange('churchJoinDate', 'value', e.target.value)} />
                            </PrivacyInputWrapper>
                             <PrivacyInputWrapper label={`${currentClassInfo?.typeLabel} Join Date`} field="classJoinDate">
                                 <Input type="date" value={formData.classJoinDate.value} onChange={e => handlePrivacyChange('classJoinDate', 'value', e.target.value)} />
                            </PrivacyInputWrapper>
                             <PrivacyInputWrapper label={customLabels?.spiritualGifts || 'Spiritual Gifts (one per line)'} field="spiritualGifts">
                                <Textarea value={formData.spiritualGifts.value.join('\n')} onChange={e => handlePrivacyChange('spiritualGifts', 'value', e.target.value.split('\n'))} rows={3} />
                             </PrivacyInputWrapper>
                             <PrivacyInputWrapper label="Areas of Interest (one per line)" field="areasOfInterest">
                                <Textarea value={formData.areasOfInterest.value.join('\n')} onChange={e => handlePrivacyChange('areasOfInterest', 'value', e.target.value.split('\n'))} rows={3} />
                             </PrivacyInputWrapper>
                        </div>
                    </Card>
                      <Card className="p-6">
                        <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-200 mb-4 border-b pb-2 dark:border-slate-700">Professional Information</h3>
                        <div className="space-y-4">
                             <PrivacyInputWrapper label="Employer" field="employer">
                                <Input value={formData.employer.value} onChange={e => handlePrivacyChange('employer', 'value', e.target.value)} />
                             </PrivacyInputWrapper>
                             <PrivacyInputWrapper label="Job Title" field="jobTitle">
                                <Input value={formData.jobTitle.value} onChange={e => handlePrivacyChange('jobTitle', 'value', e.target.value)} />
                             </PrivacyInputWrapper>
                             <PrivacyInputWrapper label="Employment Status" field="employmentStatus">
                                 <Select value={formData.employmentStatus.value} onChange={e => handlePrivacyChange('employmentStatus', 'value', e.target.value)}>
                                    <option value="">Not specified</option>
                                    <option value="Full-time">Full-time</option>
                                    <option value="Part-time">Part-time</option>
                                    <option value="Self-Employed">Self-Employed</option>
                                    <option value="Unemployed">Unemployed</option>
                                    <option value="Student">Student</option>
                                    <option value="Retired">Retired</option>
                                 </Select>
                             </PrivacyInputWrapper>
                        </div>
                    </Card>
                    {isCurrentUserProfile && currentClassInfo && (
                        <Card className="p-6">
                            <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-200 mb-4 border-b pb-2 dark:border-slate-700">App Settings</h3>
                            <div className="space-y-4">
                                <Select label="Theme" value={userTheme} onChange={e => setTheme(e.target.value as Theme)}>
                                    <option value="system">System Default</option>
                                    <option value="light">Light</option>
                                    <option value="dark">Dark</option>
                                </Select>
                                 <Select label="Default Page on Login" value={formData.defaultView} onChange={e => handleInputChange('defaultView', e.target.value as View)}>
                                    {allViews.map(v => <option key={v} value={v} className="capitalize">{v}</option>)}
                                 </Select>
                                  <Select label="Default Class on Login" value={formData.defaultClassId || ''} onChange={e => handleInputChange('defaultClassId', e.target.value)}>
                                    <option value="">First Available</option>
                                    {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                  </Select>
                                  <Select label="Online Visibility on Login" value={formData.defaultOnlineVisibility} onChange={e => handleInputChange('defaultOnlineVisibility', e.target.value as 'visible' | 'invisible')}>
                                    <option value="visible">Visible</option>
                                    <option value="invisible">Invisible</option>
                                  </Select>
                                  <Select label="Chat Availability" value={formData.chatAvailability} onChange={e => handleInputChange('chatAvailability', e.target.value as 'all' | 'groups_only')}>
                                    <option value="all">Allow DMs from all members</option>
                                    <option value="groups_only">Only allow messages in groups</option>
                                  </Select>
                            </div>
                        </Card>
                    )}
                     {isCurrentUserProfile && currentClassInfo && (
                        <Card className="p-6">
                            <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-200 mb-4 border-b pb-2 dark:border-slate-700">Newsletter Preferences</h3>
                            <div className="space-y-4">
                                <Select 
                                    label="Frequency" 
                                    value={formData.newsletterPreferences.frequency}
                                    onChange={e => handleNewsletterPreferenceChange('frequency', e.target.value as NewsletterFrequency)}
                                >
                                    <option value="none">None (Unsubscribed)</option>
                                    <option value="daily">Daily</option>
                                    <option value="weekly">Weekly</option>
                                    <option value="urgent_only">Urgent Prayers Only</option>
                                </Select>
                                
                                {(formData.newsletterPreferences.frequency === 'daily' || formData.newsletterPreferences.frequency === 'weekly') && (
                                    <div>
                                        <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Include Content:</h4>
                                        <div className="space-y-3 pl-2">
                                            {currentClassInfo.newsletterSettings.availableContent.upcomingEvents && (
                                                <Toggle checked={formData.newsletterPreferences.content.upcomingEvents} onChange={checked => handleNewsletterPreferenceChange('upcomingEvents', checked)} label="Upcoming Events" />
                                            )}
                                            {currentClassInfo.newsletterSettings.availableContent.activePrayers && (
                                                <Toggle checked={formData.newsletterPreferences.content.activePrayers} onChange={checked => handleNewsletterPreferenceChange('activePrayers', checked)} label="Active Prayers" />
                                            )}
                                             {currentClassInfo.newsletterSettings.availableContent.latestNews && (
                                                <Toggle checked={formData.newsletterPreferences.content.latestNews} onChange={checked => handleNewsletterPreferenceChange('latestNews', checked)} label="Latest News" />
                                            )}
                                            {currentClassInfo.newsletterSettings.availableContent.upcomingMilestones && (
                                                <Toggle checked={formData.newsletterPreferences.content.upcomingMilestones} onChange={checked => handleNewsletterPreferenceChange('upcomingMilestones', checked)} label="Upcoming Milestones" />
                                            )}
                                            {currentClassInfo.newsletterSettings.availableContent.activeCampaigns && (
                                                <Toggle checked={formData.newsletterPreferences.content.activeCampaigns} onChange={checked => handleNewsletterPreferenceChange('activeCampaigns', checked)} label="Active Campaigns" />
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </Card>
                    )}
                </div>
            </div>
        </div>
    );
};