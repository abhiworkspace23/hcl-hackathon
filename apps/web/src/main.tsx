import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

type Status = 'pending_review' | 'next_stage';
type DocumentItem = { id: string; name: string; contentType: string; size: number };
type Mismatch = { field: 'full_name' | 'address'; submittedValue: string; documentValue: string; documentName: string; evidence: string; page: number };
type ManualCheck = { field: 'full_name' | 'address'; documentName: string; reason: string };
type AiAnalysis = { runId: string; status: 'complete'; model: string; createdAt: string; mismatches: Mismatch[]; needsManualCheck: ManualCheck[] };
type AiAvailability = { available: boolean; model: string; message: string };
type Application = {
  id: string;
  reference: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  accountType: string;
  notes: string;
  documents: DocumentItem[];
  status: Status;
  createdAt: string;
  reviewedAt?: string;
  analysis?: AiAnalysis;
};

const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png'];
const maxFileSize = 5 * 1024 * 1024;

function App() {
  const [view, setView] = useState<'customer' | 'reviewer'>('customer');
  const [applications, setApplications] = useState<Application[]>([]);
  const [selected, setSelected] = useState<Application | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [fileNames, setFileNames] = useState<Record<string, string>>({});
  const [aiStatus, setAiStatus] = useState<AiAvailability | null>(null);

  async function refresh() {
    try {
      const response = await fetch('/api/applications');
      if (!response.ok) throw new Error('Unable to load applications');
      const result = await response.json() as Application[];
      setApplications(result);
      if (selected) setSelected(result.find((item) => item.id === selected.id) ?? null);
    } catch {
      setMessage('Could not connect to the API. Start the app with npm run dev.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void refresh(); }, []);

  async function refreshAiStatus() {
    try {
      const response = await fetch('/api/ai/status');
      setAiStatus(await readJson<AiAvailability>(response));
    } catch {
      setAiStatus({ available: false, model: 'qwen3-vl:4b', message: 'Could not check local AI status. Confirm the API server is running.' });
    }
  }

  useEffect(() => { void refreshAiStatus(); }, []);

  async function submitApplication(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('');
    const form = event.currentTarget;
    const formData = new FormData(form);
    const files = ['identityDocument', 'addressDocument']
      .map((field) => formData.get(field))
      .filter((value): value is File => value instanceof File && value.size > 0);
    if (files.length !== 2) {
      setMessage('Please upload both an identity document and proof of address.');
      return;
    }
    for (const file of files) {
      if (!allowedTypes.includes(file.type)) {
        setMessage(`${file.name}: upload a PDF, JPG, or PNG file.`);
        return;
      }
      if (file.size > maxFileSize) {
        setMessage(`${file.name}: each file must be 5 MB or smaller.`);
        return;
      }
    }
    setBusy(true);
    try {
      const attachments = await Promise.all(files.map(async (file) => ({
        name: file.name,
        contentType: file.type,
        data: await readFile(file),
      })));
      const response = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.get('name'), email: formData.get('email'), phone: formData.get('phone'),
          address: formData.get('address'), accountType: formData.get('accountType'),
          notes: formData.get('notes'), documents: attachments,
        }),
      });
      const result = await readJson<{ error?: string; reference?: string }>(response);
      if (!response.ok) throw new Error(result.error ?? 'Submission failed');
      form.reset();
      setFileNames({});
      await refresh();
      setMessage(`Application ${result.reference} submitted for manual review.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Submission failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function approveApplication(id: string) {
    setBusy(true);
    setMessage('');
    try {
      const response = await fetch(`/api/applications/${id}/approve`, { method: 'PATCH' });
      const result = await readJson<{ error?: string }>(response);
      if (!response.ok) throw new Error(result.error ?? 'Could not approve application');
      await refresh();
      setMessage('Application approved and moved to the next stage.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not approve application.');
    } finally {
      setBusy(false);
    }
  }

  async function analyzeApplication(id: string) {
    setBusy(true);
    setMessage('');
    try {
      const response = await fetch(`/api/applications/${id}/analyze`, { method: 'POST' });
      const result = await readJson<AiAnalysis & { error?: string }>(response);
      if (!response.ok) throw new Error(result.error ?? 'Document comparison failed.');
      setSelected((current) => current ? { ...current, analysis: result } : current);
      await refresh();
      setMessage('Document comparison finished. Check the flagged fields against the original files.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Document comparison failed.');
      await refreshAiStatus();
    } finally {
      setBusy(false);
    }
  }

  async function downloadDocument(applicationId: string, documentId: string) {
    const response = await fetch(`/api/applications/${applicationId}/documents/${documentId}`);
    if (!response.ok) {
      setMessage('Could not open this document.');
      return;
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = response.headers.get('Content-Disposition')?.split('filename="')[1]?.replace(/"$/, '') ?? 'document';
    link.click();
    URL.revokeObjectURL(url);
  }

  const pending = applications.filter((application) => application.status === 'pending_review');
  const approved = applications.filter((application) => application.status === 'next_stage');

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#home" onClick={() => { setView('customer'); setSelected(null); }}>
          <span className="brand-mark">H</span><span>HCL <b>Onboarding</b><small>Customer application demo</small></span>
        </a>
        <nav className="nav-tabs" aria-label="Application views">
          <button className={view === 'customer' ? 'nav-tab active' : 'nav-tab'} onClick={() => { setView('customer'); setSelected(null); }}>Customer</button>
          <button className={view === 'reviewer' ? 'nav-tab active' : 'nav-tab'} onClick={() => { setView('reviewer'); setSelected(null); }}>Reviewer <span className="nav-count">{pending.length}</span></button>
        </nav>
        <span className="prototype-label">PROTOTYPE</span>
      </header>

      <main className="page-content">
        <div className="page-heading">
          <div><div className="eyebrow">CUSTOMER ONBOARDING</div><h1>{view === 'customer' ? 'Start your application' : selected ? 'Review application' : 'Review applications'}</h1>
            <p>{view === 'customer' ? 'Complete the form and upload your supporting documents.' : selected ? `Application ${selected.reference}` : 'Review submitted applications and move ready cases forward.'}</p>
          </div>
          {view === 'reviewer' && selected && <button className="button button-secondary" onClick={() => setSelected(null)}>← All applications</button>}
        </div>

        {message && <div className="notice" role="status"><span>{message}</span><button aria-label="Dismiss message" onClick={() => setMessage('')}>×</button></div>}

        {view === 'customer' ? (
          <div className="content-grid">
            <section className="panel form-panel">
              <div className="panel-heading"><div><h2>Applicant details</h2><p>Fields marked * are required.</p></div><span className="step-pill">STEP 1 OF 2</span></div>
              <form onSubmit={submitApplication}>
                <div className="form-grid">
                  <label>Full name *<input name="name" required maxLength={100} placeholder="e.g. Alex Morgan" /></label>
                  <label>Email address *<input type="email" name="email" required maxLength={200} placeholder="alex@example.com" /></label>
                  <label>Phone number *<input type="tel" name="phone" required maxLength={30} placeholder="Enter phone number" /></label>
                  <label>Account type *<select name="accountType" required defaultValue=""><option value="" disabled>Select an account</option><option>Everyday savings</option><option>Student savings</option><option>Joint savings</option></select></label>
                  <label className="full-width">Residential address *<textarea name="address" required maxLength={500} rows={2} placeholder="Street, city, postal code" /></label>
                  <label className="full-width">Anything the reviewer should know <span className="optional">Optional</span><textarea name="notes" maxLength={1000} rows={3} placeholder="Add a note (optional)" /></label>
                </div>
                <div className="section-divider" />
                <div className="panel-heading upload-heading"><div><h2>Supporting documents</h2><p>Use synthetic sample files only. PDF, JPG, or PNG · Max 5 MB each.</p></div><span className="step-pill">STEP 2 OF 2</span></div>
                <div className="upload-grid">
                  <label className="upload-box"><span className="upload-icon">↑</span><span><b>Identity document *</b><small>{fileNames.identityDocument ?? "Passport, driver's licence, or sample ID"}</small></span><input type="file" name="identityDocument" required accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={(event) => setFileNames((current) => ({ ...current, identityDocument: event.target.files?.[0]?.name ?? '' }))} /></label>
                  <label className="upload-box"><span className="upload-icon">↑</span><span><b>Proof of address *</b><small>{fileNames.addressDocument ?? 'Utility bill or sample statement'}</small></span><input type="file" name="addressDocument" required accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={(event) => setFileNames((current) => ({ ...current, addressDocument: event.target.files?.[0]?.name ?? '' }))} /></label>
                </div>
                <div className="form-footer"><span>Your application will be reviewed by a person.</span><button className="button button-primary" type="submit" disabled={busy}>{busy ? 'Submitting…' : 'Submit application'} <span>→</span></button></div>
              </form>
            </section>
            <aside className="side-column">
              <section className="panel info-panel"><span className="info-icon">i</span><h3>What happens next?</h3><ol><li><span>1</span><div><b>We receive your application</b><small>Your details and files are saved securely for this demo.</small></div></li><li><span>2</span><div><b>A reviewer checks it</b><small>A person reviews your information and documents.</small></div></li><li><span>3</span><div><b>You move to the next stage</b><small>The reviewer manually approves ready applications.</small></div></li></ol></section>
              <section className="panel recent-panel"><div className="panel-heading"><div><h3>Your submissions</h3><p>Applications submitted in this browser</p></div></div>
                {applications.length === 0 ? <div className="empty-small">No applications yet.</div> : <div className="submission-list">{applications.slice(0, 4).map((application) => <div className="submission-row" key={application.id}><span><b>{application.reference}</b><small>{new Date(application.createdAt).toLocaleDateString()}</small></span><StatusBadge status={application.status} /></div>)}</div>}
              </section>
            </aside>
          </div>
        ) : selected ? (
          <section className="panel review-detail">
            <div className="detail-top"><div><div className="eyebrow">{selected.reference}</div><h2>{selected.name}</h2><p>Submitted {new Date(selected.createdAt).toLocaleString()}</p></div><StatusBadge status={selected.status} /></div>
            <div className="detail-grid"><Detail label="Email" value={selected.email} /><Detail label="Phone" value={selected.phone} /><Detail label="Account type" value={selected.accountType} /><Detail label="Residential address" value={selected.address} wide /><Detail label="Applicant note" value={selected.notes || 'No note provided'} wide /></div>
            <section className="ai-review-panel">
              <div className="ai-review-heading"><div><span className="eyebrow">LOCAL AI DOCUMENT CHECK</span><h3>Form and document comparison</h3><p>{aiStatus?.message ?? 'Checking local model…'}</p></div><button className="button button-secondary" disabled={busy} onClick={() => void analyzeApplication(selected.id)}>{busy ? 'Analyzing…' : selected.analysis ? 'Run again' : 'Extract and compare'}</button></div>
              {selected.analysis && <div className="ai-results"><div className="ai-result-meta">Model: {selected.analysis.model} · {new Date(selected.analysis.createdAt).toLocaleString()}</div>
                {selected.analysis.mismatches.length === 0 && selected.analysis.needsManualCheck.length === 0 && <div className="ai-no-mismatches">No mismatches found in the checked fields. Reviewer should still verify the original documents.</div>}
                {selected.analysis.mismatches.length > 0 && <><h4>Mismatches to review</h4>{selected.analysis.mismatches.map((item, index) => <div className="finding-row mismatch" key={`${item.field}-${index}`}><b>{item.field === 'full_name' ? 'Full name' : 'Address'}</b><div><span>Form: {item.submittedValue}</span><span>Document: {item.documentValue}</span><small>{item.documentName}, page {item.page}: “{item.evidence}”</small></div></div>)}</>}
                {selected.analysis.needsManualCheck.length > 0 && <><h4>Could not compare</h4>{selected.analysis.needsManualCheck.map((item, index) => <div className="finding-row manual-check" key={`${item.field}-${index}`}><b>{item.field === 'full_name' ? 'Full name' : 'Address'}</b><div><span>{item.documentName}</span><small>{item.reason}</small></div></div>)}</>}
                <p className="ai-caution">AI extraction can be wrong. Open the source documents and make the decision yourself.</p>
              </div>}
            </section>
            <div className="section-divider" /><div className="panel-heading"><div><h2>Submitted documents</h2><p>Open each file to review it manually.</p></div></div>
            <div className="document-list">{selected.documents.map((doc) => <div className="document-row" key={doc.id}><span className="file-icon">▤</span><div><b>{doc.name}</b><small>{doc.contentType} · {formatSize(doc.size)}</small></div><button className="button button-secondary" onClick={() => void downloadDocument(selected.id, doc.id)}>View file ↗</button></div>)}</div>
            {selected.status === 'pending_review' ? <div className="review-action"><div><b>Manual review decision</b><small>Confirm you have reviewed the form and supporting files before continuing.</small></div><button className="button button-primary" disabled={busy} onClick={() => void approveApplication(selected.id)}>{busy ? 'Saving…' : 'Approve to next stage'} <span>→</span></button></div> : <div className="approved-banner">✓ Approved for the next stage{selected.reviewedAt ? ` on ${new Date(selected.reviewedAt).toLocaleString()}` : ''}</div>}
          </section>
        ) : (
          <section className="panel queue-panel">
            <div className="queue-summary"><div className="summary-box"><small>WAITING FOR REVIEW</small><b>{pending.length}</b></div><div className="summary-box"><small>APPROVED TO NEXT STAGE</small><b>{approved.length}</b></div></div>
            <div className="queue-heading"><div><h2>Applications</h2><p>Select an application to review its details and files.</p></div><button className="button button-secondary" onClick={() => void refresh()}>↻ Refresh</button></div>
            {loading ? <div className="empty-state">Loading applications…</div> : applications.length === 0 ? <div className="empty-state"><span className="empty-icon">▤</span><b>No applications submitted</b><p>Customer applications will appear here after they are submitted.</p><button className="button button-secondary" onClick={() => setView('customer')}>Open customer form</button></div> : <div className="table-wrap"><table><thead><tr><th>REFERENCE</th><th>APPLICANT</th><th>ACCOUNT TYPE</th><th>SUBMITTED</th><th>STATUS</th><th /></tr></thead><tbody>{applications.map((application) => <tr key={application.id}><td className="reference-cell">{application.reference}</td><td><b>{application.name}</b><small>{application.email}</small></td><td>{application.accountType}</td><td>{new Date(application.createdAt).toLocaleDateString()}</td><td><StatusBadge status={application.status} /></td><td><button className="text-button" onClick={() => setSelected(application)}>Review →</button></td></tr>)}</tbody></table></div>}
          </section>
        )}
        <footer className="app-footer"><span>HCL HACKATHON · CUSTOMER ONBOARDING</span><span>Demo only · Use synthetic information and files</span></footer>
      </main>
    </div>
  );
}

function readFile(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result.split(',')[1] ?? '') : reject(new Error('Unable to read file'));
    reader.onerror = () => reject(new Error(`Unable to read ${file.name}`));
    reader.readAsDataURL(file);
  });
}

async function readJson<T>(response: Response): Promise<T> {
  const body = await response.text();
  if (!body) {
    throw new Error(response.ok ? 'The server returned an empty response.' : `Request failed (${response.status}).`);
  }
  try {
    return JSON.parse(body) as T;
  } catch {
    throw new Error(response.ok
      ? 'The server returned an invalid response. Check that the API server is running.'
      : `Request failed (${response.status}). Check that the API server is running.`);
  }
}

function Detail({ label, value, wide = false }: { label: string; value: string; wide?: boolean }) {
  return <div className={wide ? 'detail-field wide' : 'detail-field'}><small>{label}</small><span>{value}</span></div>;
}

function StatusBadge({ status }: { status: Status }) {
  return <span className={status === 'pending_review' ? 'status-badge pending' : 'status-badge approved'}><i />{status === 'pending_review' ? 'Pending review' : 'Next stage'}</span>;
}

function formatSize(bytes: number) {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);
