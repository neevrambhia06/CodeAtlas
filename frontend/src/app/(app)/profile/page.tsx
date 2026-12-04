'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { User, Mail, Briefcase, Shield, Phone, MapPin, Calendar, Heart, FileText, Edit3 } from 'lucide-react';
import { BackButton } from '@/components/BackButton';
import { EditProfile, ProfileData } from '@/components/EditProfile';

export default function ProfilePage() {
  const router = useRouter();
  const [role, setRole] = useState('Developer');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('Prefer not to say');
  
  // User details
  const [location, setLocation] = useState('');
  const [phone, setPhone] = useState('');
  const [title, setTitle] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  
  // Modal state
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [lastUpdated, setLastUpdated] = useState('Today');

  useEffect(() => {
    const storedRole = localStorage.getItem('role');
    const storedEmail = localStorage.getItem('email');
    const storedName = localStorage.getItem('name');
    const storedAge = localStorage.getItem('age');
    const storedGender = localStorage.getItem('gender');
    
    const storedLocation = localStorage.getItem('location');
    const storedPhone = localStorage.getItem('phone');
    const storedTitle = localStorage.getItem('title');
    const storedBio = localStorage.getItem('bio');
    const storedAvatarUrl = localStorage.getItem('avatarUrl');
    const storedLastUpdated = localStorage.getItem('lastUpdated');
    
    if (!storedRole) {
      router.push('/login');
    } else {
      setRole(storedRole);
      if (storedEmail) setEmail(storedEmail);
      if (storedName) setName(storedName);
      if (storedAge) setAge(storedAge);
      if (storedGender) setGender(storedGender);
      
      if (storedLocation) setLocation(storedLocation);
      if (storedPhone) setPhone(storedPhone);
      if (storedTitle) setTitle(storedTitle);
      if (storedBio) setBio(storedBio);
      if (storedAvatarUrl) setAvatarUrl(storedAvatarUrl);
      if (storedLastUpdated) setLastUpdated(storedLastUpdated);
    }
  }, [router]);

  const handleSaveModal = (data: ProfileData) => {
    setName(data.fullName);
    setEmail(data.email);
    setTitle(data.title);
    setPhone(data.phone);
    setLocation(data.location);
    setBio(data.bio);
    setAge(data.age);
    setGender(data.gender);
    setAvatarUrl(data.avatarUrl);
    
    const now = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    setLastUpdated(now);
    
    localStorage.setItem('name', data.fullName);
    localStorage.setItem('email', data.email);
    localStorage.setItem('title', data.title);
    localStorage.setItem('phone', data.phone);
    localStorage.setItem('location', data.location);
    localStorage.setItem('bio', data.bio);
    localStorage.setItem('age', data.age);
    localStorage.setItem('gender', data.gender);
    localStorage.setItem('avatarUrl', data.avatarUrl);
    localStorage.setItem('lastUpdated', now);
    
    setIsEditModalOpen(false);
  };

  const initialProfileData: ProfileData = {
    fullName: name || 'Your Name',
    email: email || 'your.email@example.com',
    title: title || '',
    phone: phone || '',
    location: location || '',
    bio: bio || '',
    age: age || '',
    gender: gender || 'Prefer not to say',
    avatarUrl: avatarUrl || '',
    lastUpdated: lastUpdated
  };

  const initials = (name || 'User')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="min-h-[calc(100vh-76px)] p-6 md:p-10 bg-bgbase relative selection:bg-secondary/20 animate-fade-in">
      <div className="w-full max-w-4xl mx-auto space-y-6">
        <BackButton label="Back to Dashboard" href="/dashboard" className="mb-2" />

        {/* Profile Card Header (16px rounded-2xl) */}
        <div className="card-premium p-8 md:p-10 rounded-2xl border border-bordercolor bg-surface shadow-sm">
          <div className="flex flex-col md:flex-row items-center md:items-start gap-6 pb-8 border-b border-bordercolor">
            <div className="w-24 h-24 rounded-2xl bg-primary/10 border-2 border-primary/20 text-primary flex items-center justify-center font-display text-3xl font-bold shadow-inner shrink-0 overflow-hidden relative">
              {avatarUrl ? (
                <Image src={avatarUrl} alt={name || 'Avatar'} fill unoptimized className="object-cover" />
              ) : (
                <span>{initials}</span>
              )}
            </div>

            <div className="flex-1 text-center md:text-left pt-1">
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 mb-2">
                <h1 className="font-display text-3xl font-bold text-primary tracking-tight">
                  {name || 'Your Profile'}
                </h1>
                <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-secondary/10 text-secondary border border-secondary/20">
                  {role}
                </span>
              </div>
              <p className="text-textmuted text-sm leading-relaxed mb-4">
                {title ? `${title} • ${email}` : email || 'Account details and preferences'}
              </p>
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 text-xs text-textmuted">
                <span className="flex items-center gap-1.5">
                  <MapPin size={14} className="text-secondary" />
                  {location || 'Location unconfigured'}
                </span>
                <span>•</span>
                <span>Last updated: {lastUpdated}</span>
              </div>
            </div>

            <button
              onClick={() => setIsEditModalOpen(true)}
              className="btn-primary px-5 py-2.5 rounded-xl text-xs font-heading font-bold uppercase tracking-wider flex items-center gap-2 shadow-md shadow-primary/10 hover:scale-[1.02] active:scale-[0.98] transition-all"
            >
              <Edit3 size={15} />
              Edit Profile
            </button>
          </div>

          {/* Details Grid (8-point grid, 16px cards) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-8">
            <div className="p-4 rounded-xl bg-bgbase border border-bordercolor space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-textmuted">
                <User size={14} className="text-primary" />
                Full Legal Name
              </div>
              <div className="text-sm font-semibold text-primary">{name || '—'}</div>
            </div>

            <div className="p-4 rounded-xl bg-bgbase border border-bordercolor space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-textmuted">
                <Mail size={14} className="text-primary" />
                Primary Email
              </div>
              <div className="text-sm font-semibold text-primary">{email || '—'}</div>
            </div>

            <div className="p-4 rounded-xl bg-bgbase border border-bordercolor space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-textmuted">
                <Briefcase size={14} className="text-secondary" />
                Professional Title
              </div>
              <div className="text-sm font-semibold text-primary">{title || '—'}</div>
            </div>

            <div className="p-4 rounded-xl bg-bgbase border border-bordercolor space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-textmuted">
                <Shield size={14} className="text-secondary" />
                Workspace Role
              </div>
              <div className="text-sm font-semibold text-primary">{role}</div>
            </div>

            <div className="p-4 rounded-xl bg-bgbase border border-bordercolor space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-textmuted">
                <Phone size={14} className="text-accent" />
                Phone Number
              </div>
              <div className="text-sm font-semibold text-primary">{phone || '—'}</div>
            </div>

            <div className="p-4 rounded-xl bg-bgbase border border-bordercolor space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-textmuted">
                <MapPin size={14} className="text-accent" />
                Geographic Location
              </div>
              <div className="text-sm font-semibold text-primary">{location || '—'}</div>
            </div>

            <div className="p-4 rounded-xl bg-bgbase border border-bordercolor space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-textmuted">
                <Calendar size={14} className="text-textmuted" />
                Age
              </div>
              <div className="text-sm font-semibold text-primary">{age || '—'}</div>
            </div>

            <div className="p-4 rounded-xl bg-bgbase border border-bordercolor space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-textmuted">
                <Heart size={14} className="text-textmuted" />
                Gender Identification
              </div>
              <div className="text-sm font-semibold text-primary">{gender || 'Prefer not to say'}</div>
            </div>

            <div className="md:col-span-2 p-4 rounded-xl bg-bgbase border border-bordercolor space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-textmuted">
                <FileText size={14} className="text-primary" />
                Professional Bio
              </div>
              <div className="text-sm font-medium text-primary leading-relaxed">
                {bio || 'No biographical information provided yet.'}
              </div>
            </div>
          </div>
        </div>
      </div>

      <EditProfile
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        initialData={initialProfileData}
        onSave={handleSaveModal}
      />
    </div>
  );
}
