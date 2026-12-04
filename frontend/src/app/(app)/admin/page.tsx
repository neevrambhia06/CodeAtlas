'use client';
import { useState } from 'react';
import { BarChart3, Users, Cpu, ShieldAlert, RefreshCw, CheckCircle2, Search } from 'lucide-react';
import { BackButton } from '@/components/BackButton';

interface SystemJob {
  id: string;
  repo: string;
  org: string;
  stage: 'PARSING' | 'GRAPHING' | 'REASONING' | 'COMPLETED' | 'FAILED';
  duration: string;
  status: 'In Progress' | 'Completed' | 'Failed';
  startedAt: string;
}

interface AuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  target: string;
  ip: string;
  severity: 'INFO' | 'WARN' | 'CRITICAL';
}

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<'analytics' | 'users' | 'jobs' | 'audit'>('analytics');
  const [searchQuery, setSearchQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Mock Active Jobs
  const [jobs] = useState<SystemJob[]>([
    { id: 'job-984', repo: 'acme-inc/payment-service', org: 'Acme Corp', stage: 'REASONING', duration: '1m 45s', status: 'In Progress', startedAt: '2 mins ago' },
    { id: 'job-983', repo: 'fintech-co/auth-microservice', org: 'Fintech Co', stage: 'COMPLETED', duration: '2m 12s', status: 'Completed', startedAt: '14 mins ago' },
    { id: 'job-982', repo: 'healthtech/patient-portal', org: 'HealthTech Global', stage: 'COMPLETED', duration: '3m 05s', status: 'Completed', startedAt: '45 mins ago' },
    { id: 'job-981', repo: 'retail-ai/recommendation-engine', org: 'Retail AI Labs', stage: 'FAILED', duration: '48s', status: 'Failed', startedAt: '1 hour ago' },
    { id: 'job-980', repo: 'acme-inc/core-monorepo', org: 'Acme Corp', stage: 'COMPLETED', duration: '4m 30s', status: 'Completed', startedAt: '3 hours ago' },
  ]);

  // Mock Audit Logs
  const auditLogs: AuditEntry[] = [
    { id: 'aud-109', timestamp: '2026-11-21 23:40:12', actor: 'admin@acme.com', action: 'ROLE_MODIFIED', target: 'user:alex@acme.com (Developer -> Admin)', ip: '192.168.1.45', severity: 'WARN' },
    { id: 'aud-108', timestamp: '2026-11-21 23:15:00', actor: 'sarah@acme.com', action: 'REPO_UPLOADED', target: 'acme-inc/payment-service (zip, 4.2MB)', ip: '172.56.21.9', severity: 'INFO' },
    { id: 'aud-107', timestamp: '2026-11-21 22:45:33', actor: 'system@codeatlas.internal', action: 'LOGIC_GAP_FLAGGED', target: 'Uncaught Exception in /checkout', ip: 'internal', severity: 'CRITICAL' },
    { id: 'aud-106', timestamp: '2026-11-21 21:02:19', actor: 'jordan@acme.com', action: 'AUTH_LOGIN_SUCCESS', target: 'session:jwt_session_8819', ip: '103.22.45.101', severity: 'INFO' },
    { id: 'aud-105', timestamp: '2026-11-21 20:30:11', actor: 'admin@acme.com', action: 'TELEMETRY_EXPORT', target: 'org:Acme Corp (JSON archive)', ip: '192.168.1.45', severity: 'INFO' },
  ];

  const handleRefreshJobs = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
    }, 700);
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto animate-fade-in space-y-6 selection:bg-secondary/20">
      <BackButton label="Back to Dashboard" href="/dashboard" className="mb-2" />

      {/* Header with Admin Badge */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-bordercolor">
        <div>
          <h1 className="font-display text-3xl font-bold text-primary mb-1 tracking-tight">
            System Administration
          </h1>
          <p className="text-textmuted text-sm">
            Cross-organization monitoring, telemetry metrics, and security audit log.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-center">
          <span className="flex h-2.5 w-2.5 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-secondary opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-secondary" />
          </span>
          <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-secondary/10 text-secondary border border-secondary/20">
            System Admin Active
          </span>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex gap-2 border-b border-bordercolor pb-3 overflow-x-auto">
        {[
          { id: 'analytics', label: 'System Analytics', icon: BarChart3 },
          { id: 'users', label: 'User Directory', icon: Users },
          { id: 'jobs', label: 'Cross-Org Queue', icon: Cpu },
          { id: 'audit', label: 'Security Audit Log', icon: ShieldAlert },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl font-heading text-xs uppercase tracking-wider font-bold transition-all duration-200 shrink-0 ${
                isActive
                  ? 'bg-primary text-white shadow-md shadow-primary/20'
                  : 'text-textmuted hover:bg-surface hover:text-primary'
              }`}
            >
              <Icon size={15} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB CONTENT (16px cards) */}
      <div className="card-premium p-6 sm:p-8 min-h-[460px] rounded-2xl border border-bordercolor bg-surface shadow-sm">
        
        {/* TAB 1: ANALYTICS */}
        {activeTab === 'analytics' && (
          <div className="space-y-8 animate-fade-in">
            <div>
              <h2 className="font-display text-xl font-bold text-primary mb-1">Global System Telemetry</h2>
              <p className="text-xs text-textmuted">Real-time metrics aggregating all customer organizations.</p>
            </div>

            {/* KPI Cards Strip (Space Grotesk display numbers) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="p-5 rounded-2xl bg-bgbase border border-bordercolor shadow-sm">
                <div className="text-xs font-bold uppercase tracking-wider text-textmuted mb-2">Total Jobs Processed</div>
                <div className="text-3xl sm:text-4xl font-display font-black text-primary">142</div>
                <div className="flex items-center gap-1.5 text-xs text-success font-semibold mt-2">
                  <span>↑ +12.4%</span>
                  <span className="text-textmuted font-normal">vs last week</span>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-bgbase border border-bordercolor shadow-sm">
                <div className="text-xs font-bold uppercase tracking-wider text-textmuted mb-2">Active Enterprise Users</div>
                <div className="text-3xl sm:text-4xl font-display font-black text-primary">15</div>
                <div className="flex items-center gap-1.5 text-xs text-secondary font-semibold mt-2">
                  <span>Across 4 organizations</span>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-bgbase border border-bordercolor shadow-sm">
                <div className="text-xs font-bold uppercase tracking-wider text-textmuted mb-2">Avg Processing Time</div>
                <div className="text-3xl sm:text-4xl font-display font-black text-primary">2.4m</div>
                <div className="flex items-center gap-1.5 text-xs text-success font-semibold mt-2">
                  <span>↓ 18%</span>
                  <span className="text-textmuted font-normal">faster reasoning</span>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-bgbase border border-bordercolor shadow-sm">
                <div className="text-xs font-bold uppercase tracking-wider text-textmuted mb-2">AST Success Rate</div>
                <div className="text-3xl sm:text-4xl font-display font-black text-secondary">99.4%</div>
                <div className="flex items-center gap-1.5 text-xs text-success font-semibold mt-2">
                  <span>Tree-sitter operational</span>
                </div>
              </div>
            </div>

            {/* Secondary telemetry breakdown */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              <div className="p-6 rounded-2xl bg-bgbase border border-bordercolor space-y-4">
                <h3 className="font-heading text-sm font-bold text-primary uppercase tracking-wider">
                  Knowledge Graph Engine Status
                </h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-textmuted">LLM Reasoning Confidence</span>
                    <span className="font-bold text-primary font-mono">94.8%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-bordercolor overflow-hidden">
                    <div className="h-full bg-secondary rounded-full" style={{ width: '94.8%' }} />
                  </div>

                  <div className="flex justify-between items-center text-xs pt-2">
                    <span className="text-textmuted">Cross-File Call Chain Resolution</span>
                    <span className="font-bold text-primary font-mono">97.2%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-bordercolor overflow-hidden">
                    <div className="h-full bg-primary rounded-full" style={{ width: '97.2%' }} />
                  </div>
                </div>
              </div>

              <div className="p-6 rounded-2xl bg-bgbase border border-bordercolor space-y-4">
                <h3 className="font-heading text-sm font-bold text-primary uppercase tracking-wider">
                  Logic Gap Detection Metrics
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3.5 rounded-xl bg-surface border border-bordercolor text-center">
                    <div className="text-2xl font-display font-bold text-error">42</div>
                    <div className="text-[11px] text-textmuted font-semibold mt-0.5">Total Gaps Found</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-surface border border-bordercolor text-center">
                    <div className="text-2xl font-display font-bold text-success">38</div>
                    <div className="text-[11px] text-textmuted font-semibold mt-0.5">Accurate Detections</div>
                  </div>
                </div>
                <div className="text-xs text-textmuted text-center">
                  Engine Accuracy: <strong className="text-primary font-mono">90.5%</strong> based on developer feedback.
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: USERS */}
        {activeTab === 'users' && (
          <div className="space-y-6 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold text-primary mb-1">User Directory</h2>
                <p className="text-xs text-textmuted">View and modify authorization roles across all registered users.</p>
              </div>
              <div className="relative w-full sm:w-64">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-textmuted" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search user or email..."
                  className="w-full pl-9 pr-4 py-2 bg-bgbase border border-bordercolor rounded-xl text-xs text-primary focus:outline-none focus:ring-2 focus:ring-primary font-medium"
                />
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-bordercolor">
              <table className="w-full text-left text-sm">
                <thead className="bg-bgbase text-textmuted text-[11px] font-bold uppercase tracking-wider border-b border-bordercolor">
                  <tr>
                    <th className="px-5 py-3">User ID</th>
                    <th className="px-5 py-3">Name & Email</th>
                    <th className="px-5 py-3">Assigned Role</th>
                    <th className="px-5 py-3">Consent Status</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-bordercolor">
                  {[
                    { id: 'usr-001', name: 'Admin User', email: 'admin@acme.com', role: 'Admin', consent: 'Verified v1.0' },
                    { id: 'usr-002', name: 'Alex Rivera', email: 'alex@acme.com', role: 'Developer', consent: 'Verified v1.0' },
                    { id: 'usr-003', name: 'Sarah Chen', email: 'sarah@acme.com', role: 'Developer', consent: 'Verified v1.0' },
                    { id: 'usr-004', name: 'Jordan Patel', email: 'jordan@acme.com', role: 'Viewer', consent: 'Verified v1.0' },
                    { id: 'usr-005', name: 'Elena Rostova', email: 'elena@fintech.io', role: 'Developer', consent: 'Verified v1.0' },
                  ]
                    .filter((u) => u.name.toLowerCase().includes(searchQuery.toLowerCase()) || u.email.toLowerCase().includes(searchQuery.toLowerCase()))
                    .map((user) => (
                      <tr key={user.id} className="hover:bg-bgbase/40 transition-colors">
                        <td className="px-5 py-3.5 font-mono text-xs text-textmuted">{user.id}</td>
                        <td className="px-5 py-3.5">
                          <div className="font-semibold text-primary">{user.name}</div>
                          <div className="text-xs text-textmuted">{user.email}</div>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-bold ${
                            user.role === 'Admin'
                              ? 'bg-secondary/10 text-secondary border border-secondary/20'
                              : 'bg-primary/10 text-primary border border-primary/20'
                          }`}>
                            {user.role}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="inline-flex items-center gap-1 text-xs text-success font-semibold">
                            <CheckCircle2 size={13} />
                            {user.consent}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            onClick={() => alert(`Role management modal for ${user.email}`)}
                            className="text-xs text-secondary hover:underline font-bold"
                          >
                            Edit Role
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: JOBS */}
        {activeTab === 'jobs' && (
          <div className="space-y-6 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold text-primary mb-1">Cross-Organization Job Queue</h2>
                <p className="text-xs text-textmuted">Live pipeline queue showing parsing, knowledge graphing, and LLM reasoning jobs.</p>
              </div>
              <button
                onClick={handleRefreshJobs}
                className="btn-secondary px-3.5 py-2 rounded-xl text-xs font-heading font-bold uppercase tracking-wider flex items-center gap-2 self-start sm:self-center"
              >
                <RefreshCw size={14} className={isRefreshing ? 'animate-spin' : ''} />
                Refresh Queue
              </button>
            </div>

            <div className="overflow-x-auto rounded-xl border border-bordercolor">
              <table className="w-full text-left text-sm">
                <thead className="bg-bgbase text-textmuted text-[11px] font-bold uppercase tracking-wider border-b border-bordercolor">
                  <tr>
                    <th className="px-5 py-3">Job ID</th>
                    <th className="px-5 py-3">Repository</th>
                    <th className="px-5 py-3">Organization</th>
                    <th className="px-5 py-3">Active Stage</th>
                    <th className="px-5 py-3">Duration</th>
                    <th className="px-5 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-bordercolor">
                  {jobs.map((job) => (
                    <tr key={job.id} className="hover:bg-bgbase/40 transition-colors">
                      <td className="px-5 py-3.5 font-mono text-xs text-textmuted font-semibold">{job.id}</td>
                      <td className="px-5 py-3.5 font-bold text-primary font-mono text-xs">{job.repo}</td>
                      <td className="px-5 py-3.5 text-xs text-textmuted">{job.org}</td>
                      <td className="px-5 py-3.5">
                        <span className="px-2 py-0.5 rounded bg-surface border border-bordercolor text-[11px] font-mono font-bold text-primary">
                          {job.stage}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs font-mono text-textmuted">{job.duration}</td>
                      <td className="px-5 py-3.5 text-right">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${
                          job.status === 'Completed'
                            ? 'bg-success/10 text-success border border-success/20'
                            : job.status === 'In Progress'
                            ? 'bg-secondary/10 text-secondary border border-secondary/20'
                            : 'bg-error/10 text-error border border-error/20'
                        }`}>
                          {job.status === 'In Progress' && (
                            <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse" />
                          )}
                          {job.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: AUDIT LOGS */}
        {activeTab === 'audit' && (
          <div className="space-y-6 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold text-primary mb-1">Security & Access Audit Logs</h2>
                <p className="text-xs text-textmuted">Immutable ledger of authentication, authorization changes, and data access events.</p>
              </div>
              <button
                onClick={() => alert('Exporting signed audit ledger in JSON/CSV format...')}
                className="btn-secondary px-3.5 py-2 rounded-xl text-xs font-heading font-bold uppercase tracking-wider self-start sm:self-center"
              >
                Export Audit Ledger
              </button>
            </div>

            <div className="overflow-x-auto rounded-xl border border-bordercolor">
              <table className="w-full text-left text-sm">
                <thead className="bg-bgbase text-textmuted text-[11px] font-bold uppercase tracking-wider border-b border-bordercolor">
                  <tr>
                    <th className="px-5 py-3">Timestamp (UTC)</th>
                    <th className="px-5 py-3">Actor</th>
                    <th className="px-5 py-3">Event Action</th>
                    <th className="px-5 py-3">Target Details</th>
                    <th className="px-5 py-3">IP Address</th>
                    <th className="px-5 py-3 text-right">Severity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-bordercolor">
                  {auditLogs.map((entry) => (
                    <tr key={entry.id} className="hover:bg-bgbase/40 transition-colors">
                      <td className="px-5 py-3.5 font-mono text-xs text-textmuted">{entry.timestamp}</td>
                      <td className="px-5 py-3.5 font-medium text-xs text-primary">{entry.actor}</td>
                      <td className="px-5 py-3.5">
                        <code className="px-2 py-0.5 rounded bg-bgbase border border-bordercolor text-xs font-bold text-primary font-mono">
                          {entry.action}
                        </code>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-textmuted max-w-xs truncate">{entry.target}</td>
                      <td className="px-5 py-3.5 font-mono text-xs text-textmuted">{entry.ip}</td>
                      <td className="px-5 py-3.5 text-right">
                        <span className={`inline-flex px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider ${
                          entry.severity === 'CRITICAL'
                            ? 'bg-error/15 text-error border border-error/30'
                            : entry.severity === 'WARN'
                            ? 'bg-accent/15 text-accent border border-accent/30'
                            : 'bg-primary/10 text-primary border border-primary/20'
                        }`}>
                          {entry.severity}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
