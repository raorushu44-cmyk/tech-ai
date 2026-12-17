import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  PackageCheck,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { JobStatus, RepairJob, formatINR } from '../data/catalog';
import { TranslationKey } from '../i18n/dictionary';
import { useI18n } from '../i18n/I18nContext';

interface RepairTrackerProps {
  jobs: RepairJob[];
  setJobs: React.Dispatch<React.SetStateAction<RepairJob[]>>;
}

const STATUS_OPTIONS: JobStatus[] = ['Received', 'Part Pending', 'Ready for Pickup'];

const STATUS_LABEL_KEYS: Record<JobStatus, TranslationKey> = {
  Received: 'tracker.statusReceived',
  'Part Pending': 'tracker.statusPartPending',
  'Ready for Pickup': 'tracker.statusReady',
};

function getStatusBadgeClasses(status: JobStatus): string {
  switch (status) {
    case 'Received':
      return 'bg-sky-500/15 text-sky-300 border border-sky-400/35';
    case 'Part Pending':
      return 'bg-amber-500/15 text-amber-300 border border-amber-400/35';
    case 'Ready for Pickup':
      return 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/35';
  }
}

function getStatusIcon(status: JobStatus) {
  switch (status) {
    case 'Received':
      return <Clock className="w-3.5 h-3.5" />;
    case 'Part Pending':
      return <PackageCheck className="w-3.5 h-3.5" />;
    case 'Ready for Pickup':
      return <CheckCircle2 className="w-3.5 h-3.5" />;
  }
}

export const RepairTracker: React.FC<RepairTrackerProps> = ({ jobs, setJobs }) => {
  const { t } = useI18n();
  const [customerName, setCustomerName] = useState('');
  const [device, setDevice] = useState('');
  const [issueSpecs, setIssueSpecs] = useState('');
  const [estimatedCost, setEstimatedCost] = useState('');
  const [status, setStatus] = useState<JobStatus>('Received');

  const [filterStatus, setFilterStatus] = useState<'All' | JobStatus>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedJobId, setCopiedJobId] = useState<string | null>(null);

  const counts = useMemo(() => {
    return {
      total: jobs.length,
      received: jobs.filter((j) => j.status === 'Received').length,
      pending: jobs.filter((j) => j.status === 'Part Pending').length,
      ready: jobs.filter((j) => j.status === 'Ready for Pickup').length,
    };
  }, [jobs]);

  const filteredJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return jobs.filter((job) => {
      const matchesStatus = filterStatus === 'All' || job.status === filterStatus;
      const matchesSearch =
        !q ||
        job.customerName.toLowerCase().includes(q) ||
        job.device.toLowerCase().includes(q) ||
        job.issueSpecs.toLowerCase().includes(q) ||
        job.id.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [jobs, filterStatus, searchQuery]);

  const handleAddJob = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !device.trim()) return;

    const nextNumber = 1043 + jobs.length;
    const newJob: RepairJob = {
      id: `JOB-${nextNumber}`,
      customerName: customerName.trim(),
      device: device.trim(),
      issueSpecs: issueSpecs.trim() || 'General inspection & diagnostic',
      estimatedCost: Math.max(0, Math.round(Number(estimatedCost) || 0)),
      status,
      createdAt: new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    setJobs((prev) => [newJob, ...prev]);
    setCustomerName('');
    setDevice('');
    setIssueSpecs('');
    setEstimatedCost('');
    setStatus('Received');
  };

  const handleStatusChange = (jobId: string, nextStatus: JobStatus) => {
    setJobs((prev) =>
      prev.map((job) => (job.id === jobId ? { ...job, status: nextStatus } : job))
    );
  };

  const handleDeleteJob = (jobId: string) => {
    setJobs((prev) => prev.filter((job) => job.id !== jobId));
  };

  const handleCopyWhatsAppUpdate = async (job: RepairJob) => {
    const statusLine =
      job.status === 'Ready for Pickup'
        ? t('waJob.ready')
        : job.status === 'Part Pending'
          ? t('waJob.pending')
          : t('waJob.received');

    const message = [
      t('waJob.header', { id: job.id }),
      t('waJob.greeting', { customer: job.customerName }),
      statusLine,
      '',
      t('waJob.device', { device: job.device }),
      t('waJob.specs', { specs: job.issueSpecs }),
      t('waJob.cost', { cost: formatINR(job.estimatedCost) }),
      '',
      t('waJob.footer'),
    ].join('\n');

    try {
      await navigator.clipboard.writeText(message);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = message;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }

    setCopiedJobId(job.id);
    setTimeout(() => {
      setCopiedJobId((prev) => (prev === job.id ? null : prev));
    }, 2400);
  };

  return (
    <div className="space-y-6">
      {/* Add Customer Job Form */}
      <form
        onSubmit={handleAddJob}
        className="bg-[#1E293B] border border-[#334155] rounded-xl p-5 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-[#F8FAFC]">{t('tracker.formTitle')}</h2>
            <p className="text-sm text-[#94A3B8] mt-0.5">{t('tracker.formSubtitle')}</p>
          </div>
          <div className="text-xs text-[#94A3B8] flex items-center gap-2 font-mono-num">
            <span>{t('tracker.countTotal', { count: counts.total })}</span>
            <span aria-hidden="true">·</span>
            <span>{t('tracker.countReceived', { count: counts.received })}</span>
            <span aria-hidden="true">·</span>
            <span>{t('tracker.countPending', { count: counts.pending })}</span>
            <span aria-hidden="true">·</span>
            <span>{t('tracker.countReady', { count: counts.ready })}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-3">
            <label htmlFor="job-customer" className="block text-xs font-medium text-[#94A3B8] mb-1">
              {t('tracker.labelCustomer')}
            </label>
            <input
              id="job-customer"
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder={t('tracker.placeholderCustomer')}
              className="w-full rounded-xl bg-[#0B1120] border border-[#334155] px-3 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:border-[#FACC15]"
            />
          </div>

          <div className="lg:col-span-3">
            <label htmlFor="job-device" className="block text-xs font-medium text-[#94A3B8] mb-1">
              {t('tracker.labelDevice')}
            </label>
            <input
              id="job-device"
              type="text"
              required
              value={device}
              onChange={(e) => setDevice(e.target.value)}
              placeholder={t('tracker.placeholderDevice')}
              className="w-full rounded-xl bg-[#0B1120] border border-[#334155] px-3 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:border-[#FACC15]"
            />
          </div>

          <div className="lg:col-span-3">
            <label htmlFor="job-issue" className="block text-xs font-medium text-[#94A3B8] mb-1">
              {t('tracker.labelIssue')}
            </label>
            <input
              id="job-issue"
              type="text"
              value={issueSpecs}
              onChange={(e) => setIssueSpecs(e.target.value)}
              placeholder={t('tracker.placeholderIssue')}
              className="w-full rounded-xl bg-[#0B1120] border border-[#334155] px-3 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:border-[#FACC15]"
            />
          </div>

          <div className="lg:col-span-1">
            <label htmlFor="job-cost" className="block text-xs font-medium text-[#94A3B8] mb-1">
              {t('tracker.labelCost')}
            </label>
            <input
              id="job-cost"
              type="number"
              min={0}
              required
              value={estimatedCost}
              onChange={(e) => setEstimatedCost(e.target.value)}
              placeholder="2200"
              className="w-full rounded-xl bg-[#0B1120] border border-[#334155] px-3 py-2 text-sm text-[#F8FAFC] font-mono-num placeholder-[#64748B] focus:outline-none focus:border-[#FACC15]"
            />
          </div>

          <div className="lg:col-span-2 flex items-end gap-2">
            <div className="flex-1 min-w-0">
              <label htmlFor="job-status" className="block text-xs font-medium text-[#94A3B8] mb-1">
                {t('tracker.labelStatus')}
              </label>
              <select
                id="job-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as JobStatus)}
                className="w-full rounded-xl bg-[#0B1120] border border-[#334155] px-2.5 py-2 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#FACC15]"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {t(STATUS_LABEL_KEYS[opt])}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FACC15] hover:bg-[#fde047] text-[#0F172A] font-semibold text-sm transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            {t('tracker.addJobBtn')}
          </button>
        </div>
      </form>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(['All', ...STATUS_OPTIONS] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilterStatus(tab)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                filterStatus === tab
                  ? 'bg-[#FACC15] text-[#0F172A]'
                  : 'bg-[#1E293B] text-[#94A3B8] border border-[#334155] hover:text-[#F8FAFC]'
              }`}
            >
              {tab === 'All' ? t('tracker.filterAll') : t(STATUS_LABEL_KEYS[tab])}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('tracker.searchPlaceholder')}
            aria-label={t('tracker.searchPlaceholder')}
            className="w-full rounded-xl bg-[#1E293B] border border-[#334155] pl-9 pr-3 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:border-[#FACC15]"
          />
        </div>
      </div>

      {/* Job Cards */}
      {filteredJobs.length === 0 ? (
        <div className="bg-[#1E293B] border border-[#334155] rounded-xl p-10 text-center space-y-2">
          <p className="text-sm font-medium text-[#F8FAFC]">{t('tracker.emptyTitle')}</p>
          <p className="text-xs text-[#94A3B8]">{t('tracker.emptyDesc')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredJobs.map((job) => {
            const isCopied = copiedJobId === job.id;
            return (
              <article
                key={job.id}
                className="bg-[#1E293B] border border-[#334155] rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-[#F8FAFC] truncate">
                        {job.customerName}
                      </h3>
                      <div className="text-xs text-[#94A3B8] flex items-center gap-2 font-mono-num mt-0.5">
                        <span>{job.id}</span>
                        <span aria-hidden="true">·</span>
                        <span>{job.createdAt}</span>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 ${getStatusBadgeClasses(
                        job.status
                      )}`}
                    >
                      {getStatusIcon(job.status)}
                      {t(STATUS_LABEL_KEYS[job.status])}
                    </span>
                  </div>

                  <div className="pt-1">
                    <p className="text-sm font-medium text-[#F8FAFC]">{job.device}</p>
                    <p className="text-xs text-[#94A3B8] mt-1 leading-relaxed">
                      {job.issueSpecs}
                    </p>
                  </div>
                </div>

                <div className="space-y-3 pt-3 border-t border-[#334155]/70">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <span className="text-xs text-[#94A3B8] block">
                        {t('tracker.estimatedCostLabel')}
                      </span>
                      <span className="text-base font-bold text-[#FACC15] font-mono-num">
                        {formatINR(job.estimatedCost)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        aria-label={`Change status for ${job.customerName}`}
                        value={job.status}
                        onChange={(e) =>
                          handleStatusChange(job.id, e.target.value as JobStatus)
                        }
                        className="rounded-lg bg-[#0B1120] border border-[#334155] px-2.5 py-1.5 text-xs text-[#F8FAFC] focus:outline-none focus:border-[#FACC15]"
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {t(STATUS_LABEL_KEYS[opt])}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => handleDeleteJob(job.id)}
                        className="p-1.5 rounded-lg text-[#94A3B8] hover:text-red-400 hover:bg-red-500/10 transition-colors"
                        aria-label={`Delete job ${job.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleCopyWhatsAppUpdate(job)}
                    className={`w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      isCopied
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                        : 'bg-[#0B1120] hover:bg-[#334155]/50 text-[#F8FAFC] border border-[#334155] hover:border-[#FACC15]/70'
                    }`}
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        {t('tracker.copiedStatusBtn')}
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-[#FACC15]" />
                        {t('tracker.copyStatusBtn')}
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
