'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { User, Building2, Bell, Shield, Key, Plus, Trash2, Check, Copy, AlertTriangle, Lock, Smartphone } from 'lucide-react';
import { BackButton } from '@/components/BackButton';
import { fetchApi } from '@/lib/api';

interface OrgMember {
  id: string;
  name: string;
  email: string;
  role: 'Owner' | 'Admin' | 'Developer' | 'Viewer';
  status: 'Active' | 'Pending';
}

export default function SettingsProfile() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'profile' | 'security' | 'organization' | 'notifications' | 'privacy' | 'apikeys'>('profile');
  
  // Two-Factor Authentication (2FA / MFA) State
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [mfaLoading, setMfaLoading] = useState(false);
  const [mfaSetupData, setMfaSetupData] = useState<{
    secret: string;
    provisioning_uri: string;
    recovery_codes: string[];
  } | null>(null);
  const [verificationCode, setVerificationCode] = useState('');
  const [mfaError, setMfaError] = useState('');
  const [mfaSuccess, setMfaSuccess] = useState('');
  const [showDisableModal, setShowDisableModal] = useState(false);
  const [disablePassword, setDisablePassword] = useState('');
  const [disableCode, setDisableCode] = useState('');
  const [showRecoveryModal, setShowRecoveryModal] = useState(false);
  const [savedRecoveryCodes, setSavedRecoveryCodes] = useState<string[]>([]);
  const [copiedCodes, setCopiedCodes] = useState(false);

  useEffect(() => {
    fetchApi('/auth/mfa/status')
      .then((res) => res.json())
      .then((data) => {
        if (data && typeof data.mfa_enabled === 'boolean') {
          setMfaEnabled(data.mfa_enabled);
        }
      })
      .catch(() => {});
  }, []);

  const handleStartMfaSetup = async () => {
    setMfaLoading(true);
    setMfaError('');
    setMfaSuccess('');
    try {
      const res = await fetchApi('/auth/mfa/setup', { method: 'POST' });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || 'Failed to start MFA setup');
      }
      const data = await res.json();
      setMfaSetupData(data);
      setSavedRecoveryCodes(data.recovery_codes || []);
    } catch (err: unknown) {
      setMfaError(err instanceof Error ? err.message : 'Error setting up MFA');
    } finally {
      setMfaLoading(false);
    }
  };

  const handleVerifyMfaSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verificationCode) return;
    setMfaLoading(true);
    setMfaError('');
    try {
      const res = await fetchApi('/auth/mfa/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: verificationCode.trim() }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || 'Invalid verification code');
      }
      setMfaEnabled(true);
      setShowRecoveryModal(true);
      setMfaSetupData(null);
      setVerificationCode('');
      setMfaSuccess('Two-factor authentication successfully enabled!');
    } catch (err: unknown) {
      setMfaError(err instanceof Error ? err.message : 'Error verifying code');
    } finally {
      setMfaLoading(false);
    }
  };

  const handleDisableMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!disablePassword || !disableCode) {
      setMfaError('Please provide both password and verification code');
      return;
    }
    setMfaLoading(true);
    setMfaError('');
    try {
      const res = await fetchApi('/auth/mfa/disable', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: disablePassword, code: disableCode.trim() }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || 'Failed to disable MFA');
      }
      setMfaEnabled(false);
      setShowDisableModal(false);
      setDisablePassword('');
      setDisableCode('');
      setMfaSuccess('Two-factor authentication has been disabled.');
    } catch (err: unknown) {
      setMfaError(err instanceof Error ? err.message : 'Error disabling MFA');
    } finally {
      setMfaLoading(false);
    }
  };

  const handleCopyRecoveryCodes = () => {
    navigator.clipboard.writeText(savedRecoveryCodes.join('\n'));
    setCopiedCodes(true);
    setTimeout(() => setCopiedCodes(false), 2000);
  };
  
  // Organization State
  const [members, setMembers] = useState<OrgMember[]>([
    { id: 'm-1', name: 'Admin User', email: 'admin@acme.com', role: 'Owner', status: 'Active' },
    { id: 'm-2', name: 'Alex Rivera', email: 'alex@acme.com', role: 'Developer', status: 'Active' },
    { id: 'm-3', name: 'Sarah Chen', email: 'sarah@acme.com', role: 'Developer', status: 'Active' },
    { id: 'm-4', name: 'Jordan Patel', email: 'jordan@acme.com', role: 'Viewer', status: 'Pending' },
  ]);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'Developer' | 'Viewer' | 'Admin'>('Developer');

  // Notification Toggles State
  const [notifyAnalysis, setNotifyAnalysis] = useState(true);
  const [notifyGaps, setNotifyGaps] = useState(true);
  const [notifySecurity, setNotifySecurity] = useState(true);
  const [notifyDigest, setNotifyDigest] = useState(false);

  // API Keys State
  const [apiKeys, setApiKeys] = useState([
    { id: 'key_1', name: 'CI/CD GitHub Action', key: 'ca_live_948f20381023948b', created: '2 days ago', lastUsed: '1 hour ago' },
    { id: 'key_2', name: 'Local CLI Tool', key: 'ca_live_38210938472910ba', created: '3 weeks ago', lastUsed: '5 days ago' },
  ]);
  const [copiedKeyId, setCopiedKeyId] = useState<string | null>(null);

  // Danger Zone Deletion State
  const [deleteConfirmation, setDeleteConfirmation] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const handleCopyKey = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKeyId(id);
    setTimeout(() => setCopiedKeyId(null), 2000);
  };

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail) return;
    const newMember: OrgMember = {
      id: `m-${Date.now()}`,
      name: inviteEmail.split('@')[0],
      email: inviteEmail,
      role: inviteRole,
      status: 'Pending',
    };
    setMembers([...members, newMember]);
    setInviteEmail('');
    setIsInviteModalOpen(false);
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmation !== 'DELETE') {
      setDeleteError('Please type "DELETE" exactly to confirm.');
      return;
    }

    setIsDeleting(true);
    setDeleteError('');

    try {
      const res = await fetchApi('/users/me', {
        method: 'DELETE',
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.detail || data.error?.message || 'Failed to delete account');
      }

      router.push('/register?deleted=true');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'An error occurred during account deletion';
      setDeleteError(message);
      setIsDeleting(false);
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto animate-fade-in space-y-6 selection:bg-secondary/20">
      <BackButton label="Back to Dashboard" href="/dashboard" className="mb-2" />
      
      <div className="mb-6">
        <h1 className="font-display text-3xl font-bold text-primary mb-1 tracking-tight">
          Settings & Workspace
        </h1>
        <p className="text-textmuted text-sm">
          Manage your account profile, team access, notification rules, and compliance controls.
        </p>
      </div>

      <div className="flex flex-col md:flex-row gap-6">
        {/* Navigation Sidebar Tabs */}
        <div className="w-full md:w-64 shrink-0 space-y-1.5">
          {[
            { id: 'profile', label: 'Account Profile', icon: User },
            { id: 'security', label: 'Security & 2FA', icon: Lock },
            { id: 'organization', label: 'Team & Org', icon: Building2 },
            { id: 'notifications', label: 'Notifications', icon: Bell },
            { id: 'apikeys', label: 'API & Integrations', icon: Key },
            { id: 'privacy', label: 'Privacy & DPDP', icon: Shield },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-heading text-sm font-semibold transition-all duration-200 ${
                  isActive
                    ? 'bg-primary text-white shadow-md shadow-primary/20'
                    : 'text-textmuted hover:bg-surface hover:text-primary'
                }`}
              >
                <Icon size={17} className={isActive ? 'text-white' : 'text-textmuted'} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Content Area (16px rounded card) */}
        <div className="flex-1 card-premium p-6 sm:p-8 min-h-[460px] rounded-2xl border border-bordercolor bg-surface shadow-sm">
          
          {/* TAB 1: PROFILE */}
          {activeTab === 'profile' && (
            <div className="space-y-6 animate-fade-in max-w-xl">
              <div>
                <h2 className="font-display text-xl font-bold text-primary mb-1">Personal Profile</h2>
                <p className="text-xs text-textmuted">Update your display information and default preferences.</p>
              </div>

              <div className="space-y-4 pt-2">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-textmuted mb-1.5">
                    Display Name
                  </label>
                  <input
                    type="text"
                    defaultValue="Admin User"
                    className="w-full bg-bgbase border border-bordercolor rounded-xl px-4 py-2.5 text-primary text-sm focus:outline-none focus:ring-2 focus:ring-primary transition-all font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-textmuted mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    defaultValue="admin@acme.com"
                    disabled
                    className="w-full bg-surface border border-bordercolor rounded-xl px-4 py-2.5 text-textmuted text-sm cursor-not-allowed opacity-75 font-medium"
                  />
                  <span className="text-[11px] text-textmuted mt-1 block">Managed by Organization Administrator.</span>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-textmuted mb-1.5">
                    Timezone
                  </label>
                  <select className="w-full bg-bgbase border border-bordercolor rounded-xl px-4 py-2.5 text-primary text-sm focus:outline-none focus:ring-2 focus:ring-primary transition-all font-medium">
                    <option>UTC (Coordinated Universal Time)</option>
                    <option>Asia/Kolkata (IST - UTC+05:30)</option>
                    <option>America/New_York (EST - UTC-05:00)</option>
                    <option>America/Los_Angeles (PST - UTC-08:00)</option>
                    <option>Europe/London (GMT - UTC+00:00)</option>
                  </select>
                </div>

                <div className="pt-2">
                  <button className="btn-primary px-6 py-2.5 rounded-xl font-heading font-bold text-xs uppercase tracking-wider shadow-md shadow-primary/20">
                    Save Profile Changes
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB: SECURITY & 2FA */}
          {activeTab === 'security' && (
            <div className="space-y-6 animate-fade-in max-w-2xl">
              <div>
                <h2 className="font-display text-xl font-bold text-primary mb-1">Security & Two-Factor Authentication</h2>
                <p className="text-xs text-textmuted">
                  Protect your account with multi-factor authentication (TOTP) and monitor credential hardening.
                </p>
              </div>

              {mfaSuccess && (
                <div className="p-3.5 rounded-xl bg-success/10 border border-success/30 text-success text-xs font-semibold flex items-center justify-between">
                  <span>{mfaSuccess}</span>
                  <button onClick={() => setMfaSuccess('')} className="text-success hover:opacity-75">✕</button>
                </div>
              )}

              {mfaError && (
                <div className="p-3.5 rounded-xl bg-error/10 border border-error/30 text-error text-xs font-semibold flex items-center justify-between">
                  <span>{mfaError}</span>
                  <button onClick={() => setMfaError('')} className="text-error hover:opacity-75">✕</button>
                </div>
              )}

              {/* MFA Card */}
              <div className="bg-bgbase border border-bordercolor rounded-2xl p-6 space-y-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                      mfaEnabled
                        ? 'bg-success/10 text-success border-success/20'
                        : 'bg-surface text-textmuted border-bordercolor'
                    }`}>
                      <Smartphone size={20} />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-primary">Authenticator App (TOTP)</h3>
                      <p className="text-xs text-textmuted mt-0.5">
                        Use apps like Google Authenticator, Authy, or 1Password to generate time-based verification codes.
                      </p>
                    </div>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold border shrink-0 ${
                    mfaEnabled
                      ? 'bg-success/10 text-success border-success/30'
                      : 'bg-surface text-textmuted border-bordercolor'
                  }`}>
                    {mfaEnabled ? 'Enabled' : 'Disabled'}
                  </span>
                </div>

                {!mfaEnabled && !mfaSetupData && (
                  <div className="pt-2">
                    <button
                      onClick={handleStartMfaSetup}
                      disabled={mfaLoading}
                      className="btn-primary px-5 py-2.5 rounded-xl font-heading font-bold text-xs uppercase tracking-wider shadow-md shadow-primary/20 disabled:opacity-50"
                    >
                      {mfaLoading ? 'Generating Secret...' : 'Set Up Two-Factor Authentication'}
                    </button>
                  </div>
                )}

                {/* Setup in progress */}
                {!mfaEnabled && mfaSetupData && (
                  <div className="border-t border-bordercolor pt-5 space-y-4 animate-fade-in">
                    <div className="space-y-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-primary">
                        Step 1: Scan Provisioning URI / Add Secret Key
                      </span>
                      <p className="text-xs text-textmuted">
                        Enter this secret key manually into your authenticator app (Google Authenticator, Authy, 1Password):
                      </p>
                      <div className="flex items-center gap-2 p-3 bg-surface border border-bordercolor rounded-xl font-mono text-sm text-secondary font-bold">
                        <span className="flex-1 break-all select-all">{mfaSetupData.secret}</span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(mfaSetupData.secret);
                            setMfaSuccess('Secret copied to clipboard!');
                            setTimeout(() => setMfaSuccess(''), 2500);
                          }}
                          className="p-1.5 hover:text-primary transition text-textmuted"
                          title="Copy Secret"
                        >
                          <Copy size={16} />
                        </button>
                      </div>
                      <div className="text-[11px] text-textmuted break-all font-mono bg-bgbase/80 p-2 rounded-lg border border-bordercolor">
                        {mfaSetupData.provisioning_uri}
                      </div>
                    </div>

                    <form onSubmit={handleVerifyMfaSetup} className="space-y-3 pt-2">
                      <span className="block text-xs font-bold uppercase tracking-wider text-primary">
                        Step 2: Enter 6-digit Code to Confirm
                      </span>
                      <div className="flex items-center gap-3">
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          placeholder="123456"
                          value={verificationCode}
                          onChange={(e) => setVerificationCode(e.target.value)}
                          className="w-40 bg-surface border border-bordercolor rounded-xl px-4 py-2.5 text-center font-mono text-lg font-bold text-primary tracking-widest focus:outline-none focus:ring-2 focus:ring-primary"
                          required
                        />
                        <button
                          type="submit"
                          disabled={mfaLoading || verificationCode.length < 6}
                          className="btn-primary px-5 py-2.5 rounded-xl font-heading font-bold text-xs uppercase tracking-wider shadow-md shadow-primary/20 disabled:opacity-50"
                        >
                          {mfaLoading ? 'Verifying...' : 'Verify & Enable'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setMfaSetupData(null)}
                          className="px-4 py-2.5 border border-bordercolor rounded-xl text-xs font-semibold text-textmuted hover:bg-surface transition"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {/* Enabled State */}
                {mfaEnabled && (
                  <div className="border-t border-bordercolor pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-xs text-textmuted">
                      Your account requires a TOTP code during each login session.
                    </p>
                    <button
                      onClick={() => setShowDisableModal(true)}
                      className="px-4 py-2 rounded-xl border border-error/30 text-error hover:bg-error/10 text-xs font-bold transition self-start sm:self-center"
                    >
                      Disable 2FA
                    </button>
                  </div>
                )}
              </div>

              {/* Password Hashing & Encryption Specs */}
              <div className="bg-bgbase border border-bordercolor rounded-2xl p-5 space-y-3 text-xs">
                <h4 className="font-bold text-primary uppercase tracking-wider text-[11px]">Security Architecture</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-textmuted">
                  <div className="bg-surface p-3 rounded-xl border border-bordercolor">
                    <span className="font-semibold text-primary block">Password Hashing</span>
                    Argon2id (t=3, m=65536, p=4) with constant-time verification.
                  </div>
                  <div className="bg-surface p-3 rounded-xl border border-bordercolor">
                    <span className="font-semibold text-primary block">Session Security</span>
                    HttpOnly, Secure, SameSite=Strict cookies with rotating JWTs.
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: ORGANIZATION */}
          {activeTab === 'organization' && (
            <div className="space-y-6 animate-fade-in">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-bordercolor">
                <div>
                  <h2 className="font-display text-xl font-bold text-primary mb-1">Organization & Team</h2>
                  <p className="text-xs text-textmuted">Manage access roles for the <span className="font-bold text-primary">Acme Corp</span> workspace.</p>
                </div>
                <button
                  onClick={() => setIsInviteModalOpen(true)}
                  className="btn-secondary px-4 py-2 rounded-xl text-xs font-heading font-bold uppercase tracking-wider flex items-center gap-2 shadow-sm shrink-0"
                >
                  <Plus size={15} />
                  Invite Member
                </button>
              </div>

              {/* Members Table */}
              <div className="overflow-x-auto rounded-xl border border-bordercolor">
                <table className="w-full text-left text-sm">
                  <thead className="bg-bgbase text-textmuted text-[11px] font-bold uppercase tracking-wider border-b border-bordercolor">
                    <tr>
                      <th className="px-5 py-3">Member</th>
                      <th className="px-5 py-3">Role</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-bordercolor">
                    {members.map((m) => (
                      <tr key={m.id} className="hover:bg-bgbase/40 transition-colors">
                        <td className="px-5 py-3.5">
                          <div className="font-semibold text-primary">{m.name}</div>
                          <div className="text-xs text-textmuted">{m.email}</div>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-bold ${
                            m.role === 'Owner'
                              ? 'bg-primary/10 text-primary border border-primary/20'
                              : m.role === 'Admin'
                              ? 'bg-secondary/10 text-secondary border border-secondary/20'
                              : 'bg-surface text-textmuted border border-bordercolor'
                          }`}>
                            {m.role}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                            m.status === 'Active' ? 'text-success' : 'text-accent'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${m.status === 'Active' ? 'bg-success' : 'bg-accent'}`} />
                            {m.status}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          {m.role !== 'Owner' && (
                            <button
                              onClick={() => setMembers(members.filter((x) => x.id !== m.id))}
                              className="text-textmuted hover:text-error transition-colors p-1"
                              title="Remove member"
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: NOTIFICATIONS */}
          {activeTab === 'notifications' && (
            <div className="space-y-6 animate-fade-in max-w-xl">
              <div>
                <h2 className="font-display text-xl font-bold text-primary mb-1">Notification Preferences</h2>
                <p className="text-xs text-textmuted">Choose when CodeAtlas dispatches automated alerts and reports.</p>
              </div>

              <div className="space-y-4 pt-2">
                {[
                  {
                    id: 'analysis',
                    title: 'Repository Analysis Complete',
                    desc: 'Receive an email notification when AST parsing and LLM reasoning finish.',
                    state: notifyAnalysis,
                    setter: setNotifyAnalysis,
                  },
                  {
                    id: 'gaps',
                    title: 'Critical Logic Gap Detections',
                    desc: 'Immediate ping when critical missing business flows or unhandled errors are flagged.',
                    state: notifyGaps,
                    setter: setNotifyGaps,
                  },
                  {
                    id: 'security',
                    title: 'Security Vulnerabilities',
                    desc: 'Alerts when auth bypasses or dangerous sinks are detected in journey flows.',
                    state: notifySecurity,
                    setter: setNotifySecurity,
                  },
                  {
                    id: 'digest',
                    title: 'Weekly Architecture Health Digest',
                    desc: 'Weekly executive summary of completeness and maintainability scores.',
                    state: notifyDigest,
                    setter: setNotifyDigest,
                  },
                ].map((item) => (
                  <div
                    key={item.id}
                    onClick={() => item.setter(!item.state)}
                    className="flex items-start justify-between gap-4 p-4 rounded-xl border border-bordercolor bg-bgbase/40 hover:bg-bgbase cursor-pointer transition-all"
                  >
                    <div>
                      <div className="text-sm font-bold text-primary">{item.title}</div>
                      <div className="text-xs text-textmuted leading-relaxed mt-0.5">{item.desc}</div>
                    </div>
                    <div
                      className={`w-11 h-6 rounded-full p-0.5 transition-colors duration-200 ease-in-out shrink-0 mt-0.5 ${
                        item.state ? 'bg-secondary' : 'bg-bordercolor'
                      }`}
                    >
                      <div
                        className={`w-5 h-5 rounded-full bg-white shadow-md transform transition-transform duration-200 ease-in-out ${
                          item.state ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: API KEYS */}
          {activeTab === 'apikeys' && (
            <div className="space-y-6 animate-fade-in">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-bordercolor">
                <div>
                  <h2 className="font-display text-xl font-bold text-primary mb-1">API Keys & Automation</h2>
                  <p className="text-xs text-textmuted">Manage API tokens for CI/CD pipelines and the CodeAtlas CLI.</p>
                </div>
                <button
                  onClick={() => {
                    const newKey = {
                      id: `key_${Date.now()}`,
                      name: 'Automated CI Token',
                      key: `ca_live_${Math.random().toString(36).substring(2, 18)}`,
                      created: 'Just now',
                      lastUsed: 'Never',
                    };
                    setApiKeys([...apiKeys, newKey]);
                  }}
                  className="btn-primary px-4 py-2 rounded-xl text-xs font-heading font-bold uppercase tracking-wider flex items-center gap-2 shadow-sm shrink-0"
                >
                  <Plus size={15} />
                  Generate New API Key
                </button>
              </div>

              <div className="space-y-3">
                {apiKeys.map((k) => (
                  <div
                    key={k.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-bordercolor bg-bgbase/50"
                  >
                    <div>
                      <div className="text-sm font-bold text-primary">{k.name}</div>
                      <div className="flex items-center gap-2 mt-1">
                        <code className="text-xs font-mono bg-surface border border-bordercolor px-2 py-0.5 rounded text-secondary font-bold">
                          {k.key.substring(0, 10)}••••••••••••••••
                        </code>
                        <button
                          onClick={() => handleCopyKey(k.id, k.key)}
                          className="text-textmuted hover:text-primary transition-colors p-1"
                          title="Copy full key"
                        >
                          {copiedKeyId === k.id ? <Check size={14} className="text-success" /> : <Copy size={14} />}
                        </button>
                        {copiedKeyId === k.id && (
                          <span className="text-[11px] font-bold text-success">Copied!</span>
                        )}
                      </div>
                      <div className="text-[11px] text-textmuted mt-1">
                        Created {k.created} • Last used: {k.lastUsed}
                      </div>
                    </div>

                    <button
                      onClick={() => setApiKeys(apiKeys.filter((x) => x.id !== k.id))}
                      className="px-3 py-1.5 rounded-lg border border-bordercolor text-textmuted hover:text-error hover:border-error/40 text-xs font-semibold self-start sm:self-center transition-colors"
                    >
                      Revoke Key
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: PRIVACY & DPDP */}
          {activeTab === 'privacy' && (
            <div className="space-y-6 animate-fade-in max-w-2xl">
              <div>
                <h2 className="font-display text-xl font-bold text-primary mb-1">Privacy & Data Governance</h2>
                <p className="text-xs text-textmuted leading-relaxed">
                  CodeAtlas processes source code and telemetry strictly under the{' '}
                  <strong className="text-primary">India Digital Personal Data Protection (DPDP) Act 2023</strong> and{' '}
                  <strong className="text-primary">GDPR</strong> standards.
                </p>
              </div>

              {/* Consent & Data Rights Summary */}
              <div className="bg-bgbase border border-bordercolor rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-primary">Data Processing Consent</span>
                  <span className="text-xs px-2.5 py-1 rounded-full bg-success/10 text-success font-bold border border-success/20">
                    Active (v1.0)
                  </span>
                </div>
                <p className="text-xs text-textmuted leading-relaxed">
                  Your consent was recorded during account registration. You retain the right to withdraw consent, export all AST artifacts, and request total erasure of personal identifiers and project data.
                </p>
                <div className="pt-1">
                  <button
                    onClick={() => alert('Exporting all workspace telemetry and AST manifests to JSON archive...')}
                    className="btn-secondary px-4 py-2 rounded-xl text-xs font-heading font-bold uppercase tracking-wider"
                  >
                    Export My Telemetry Data (JSON)
                  </button>
                </div>
              </div>

              {/* Danger Zone: Right to Erasure */}
              <div className="border border-error/30 bg-error/5 rounded-2xl p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-error/10 text-error flex items-center justify-center shrink-0 border border-error/20">
                    <AlertTriangle size={20} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-error">Danger Zone: Right to Erasure (Delete Account)</h3>
                    <p className="text-xs text-textmuted mt-1 leading-relaxed">
                      Permanently and irrevocably delete your user account, repositories, knowledge graphs, and all reasoning traces. Audit logs will be permanently pseudonymized.
                    </p>
                  </div>
                </div>

                {!showDeleteModal ? (
                  <button
                    onClick={() => setShowDeleteModal(true)}
                    className="px-4 py-2 bg-error text-white text-xs font-heading font-bold rounded-xl hover:bg-error/90 transition shadow-sm"
                  >
                    Delete Account & All Data
                  </button>
                ) : (
                  <div className="border-t border-error/20 pt-4 space-y-3 animate-fade-in">
                    <p className="text-xs font-semibold text-primary">
                      To confirm permanent deletion, please type <span className="font-mono text-error font-bold">DELETE</span> below:
                    </p>
                    <input
                      type="text"
                      value={deleteConfirmation}
                      onChange={(e) => setDeleteConfirmation(e.target.value)}
                      placeholder="DELETE"
                      className="w-full bg-surface border border-error/40 rounded-xl px-3 py-2 text-sm text-primary font-mono focus:outline-none focus:ring-2 focus:ring-error"
                      disabled={isDeleting}
                    />

                    {deleteError && (
                      <p className="text-xs text-error font-medium">{deleteError}</p>
                    )}

                    <div className="flex items-center gap-3 pt-1">
                      <button
                        onClick={handleDeleteAccount}
                        disabled={isDeleting || deleteConfirmation !== 'DELETE'}
                        className="px-4 py-2 bg-error text-white text-xs font-bold rounded-xl hover:bg-error/90 disabled:opacity-50 disabled:cursor-not-allowed transition"
                      >
                        {isDeleting ? 'Deleting All Data...' : 'Confirm Permanent Deletion'}
                      </button>
                      <button
                        onClick={() => {
                          setShowDeleteModal(false);
                          setDeleteConfirmation('');
                          setDeleteError('');
                        }}
                        disabled={isDeleting}
                        className="px-4 py-2 border border-bordercolor text-textmuted text-xs font-semibold rounded-xl hover:bg-bgbase transition"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

        </div>
      </div>

      {/* Invite Member Modal */}
      {isInviteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-fade-in">
          <div className="card-premium max-w-md w-full p-6 rounded-2xl border border-bordercolor bg-surface shadow-2xl space-y-4">
            <h3 className="font-display text-lg font-bold text-primary">Invite Team Member</h3>
            <p className="text-xs text-textmuted">
              Add a colleague to your organization to collaborate on knowledge graphs and logic gaps.
            </p>
            <form onSubmit={handleInvite} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-textmuted mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="colleague@acme.com"
                  className="w-full bg-bgbase border border-bordercolor rounded-xl px-3.5 py-2 text-sm text-primary focus:outline-none focus:ring-2 focus:ring-primary"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-textmuted mb-1">
                  Workspace Role
                </label>
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as typeof inviteRole)}
                  className="w-full bg-bgbase border border-bordercolor rounded-xl px-3.5 py-2 text-sm text-primary focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="Developer">Developer (Read, Analyze & Feedback)</option>
                  <option value="Viewer">Viewer (Read-only)</option>
                  <option value="Admin">Admin (Full Management)</option>
                </select>
              </div>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsInviteModalOpen(false)}
                  className="px-4 py-2 border border-bordercolor rounded-xl text-xs font-semibold text-textmuted hover:bg-bgbase transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary px-5 py-2 rounded-xl text-xs font-heading font-bold uppercase tracking-wider shadow-md shadow-primary/20"
                >
                  Send Invitation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Recovery Codes Modal */}
      {showRecoveryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-fade-in">
          <div className="card-premium max-w-lg w-full p-6 rounded-2xl border border-bordercolor bg-surface shadow-2xl space-y-4">
            <h3 className="font-display text-lg font-bold text-primary">Emergency Recovery Codes</h3>
            <p className="text-xs text-textmuted leading-relaxed">
              Store these single-use recovery codes in a secure password manager. If you lose access to your authenticator app, each code can be used once to log in.
            </p>

            <div className="grid grid-cols-2 gap-2 p-4 bg-bgbase rounded-xl border border-bordercolor font-mono text-xs font-bold text-secondary">
              {savedRecoveryCodes.map((code, idx) => (
                <div key={idx} className="bg-surface px-3 py-2 rounded-lg border border-bordercolor/60 text-center tracking-wider">
                  {code}
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={handleCopyRecoveryCodes}
                className="btn-secondary px-4 py-2 rounded-xl text-xs font-heading font-bold uppercase tracking-wider flex items-center gap-2"
              >
                {copiedCodes ? <Check size={14} className="text-success" /> : <Copy size={14} />}
                {copiedCodes ? 'Copied to Clipboard' : 'Copy All Codes'}
              </button>
              <button
                type="button"
                onClick={() => setShowRecoveryModal(false)}
                className="btn-primary px-5 py-2 rounded-xl text-xs font-heading font-bold uppercase tracking-wider shadow-md shadow-primary/20"
              >
                I Have Saved These Codes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Disable MFA Modal */}
      {showDisableModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-fade-in">
          <div className="card-premium max-w-md w-full p-6 rounded-2xl border border-bordercolor bg-surface shadow-2xl space-y-4">
            <h3 className="font-display text-lg font-bold text-error">Disable Two-Factor Authentication</h3>
            <p className="text-xs text-textmuted leading-relaxed">
              To disable 2FA, please enter your current account password and a valid 6-digit TOTP code or recovery code.
            </p>

            {mfaError && (
              <p className="text-xs text-error font-medium">{mfaError}</p>
            )}

            <form onSubmit={handleDisableMfa} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-textmuted mb-1">
                  Account Password
                </label>
                <input
                  type="password"
                  value={disablePassword}
                  onChange={(e) => setDisablePassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-bgbase border border-bordercolor rounded-xl px-3.5 py-2 text-sm text-primary focus:outline-none focus:ring-2 focus:ring-error"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-textmuted mb-1">
                  TOTP Code or Recovery Code
                </label>
                <input
                  type="text"
                  value={disableCode}
                  onChange={(e) => setDisableCode(e.target.value)}
                  placeholder="123456 or a1b2-c3d4"
                  className="w-full bg-bgbase border border-bordercolor rounded-xl px-3.5 py-2 text-sm text-primary font-mono focus:outline-none focus:ring-2 focus:ring-error"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowDisableModal(false);
                    setDisablePassword('');
                    setDisableCode('');
                    setMfaError('');
                  }}
                  className="px-4 py-2 border border-bordercolor rounded-xl text-xs font-semibold text-textmuted hover:bg-bgbase transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={mfaLoading || !disablePassword || !disableCode}
                  className="px-5 py-2 bg-error text-white rounded-xl text-xs font-heading font-bold uppercase tracking-wider hover:bg-error/90 disabled:opacity-50 transition"
                >
                  {mfaLoading ? 'Disabling...' : 'Confirm Disable'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
