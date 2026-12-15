import { ActionButton, ActionForm } from '../../components/ActionControls'
import { useState } from 'react';
import { dispatchDemo, useDemo } from '../../demo/demoStore';
import { demoButton, demoControl, demoSecondary } from '../../demo/demoUiUtils';

export function WebsiteAccessStatus({ officer, assignments, grants }) {
  const administrator = assignments.some(row => row.officerId === officer.id && row.role === 'system-admin' && row.status === 'Active');
  const activeGrants = grants.filter(row => row.status === 'Active');
  const canPublish = administrator || activeGrants.some(row => row.permission === 'district-editor');
  const hasAccess = canPublish || activeGrants.some(row => row.permission === 'local-contributor');
  const suspended = officer.status !== 'Active';
  const title = suspended ? 'Website access blocked' : hasAccess ? 'Website access granted' : 'No website access';
  const detail = suspended
    ? 'This account is suspended. Activate the account before it can use website access.'
    : administrator ? 'System administrator — edit and publish. Access is included with the administrator role; no additional grant is needed.'
      : canPublish ? 'District editor — can edit and publish website content.'
        : hasAccess ? 'Local contributor — can preview website content only.'
          : 'This officer cannot access website management. Grant a permission below to enable access.';
  return <div className={`rounded-xl border p-4 ${suspended ? 'border-amber-200 bg-amber-50 text-amber-900' : hasAccess ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-slate-200 bg-slate-50 text-slate-800'}`}>
    <p className="text-sm font-bold">{title}</p><p className="mt-1 text-sm leading-relaxed">{detail}</p>
  </div>;
}

export default function WebsitePermissions({ officer }) {
  const state = useDemo();
  const [permission, setPermission] = useState('district-editor');
  const [reason, setReason] = useState('');
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const grants = state.contentAssignments.filter(row => row.officerId === officer.id);
  const save = async (event, action) => {
    event.preventDefault();
    setPending(true);
    setMessage('');
    try {
      const saved = await dispatchDemo(action);
      setMessage(saved ? 'Website permissions updated.' : 'Unable to update website permissions. Please retry.');
      if (saved) setReason('');
    } catch (error) { setMessage(error.message || 'Unable to update website permissions. Please retry.'); }
    finally { setPending(false); }
  };
  return (
    <section aria-label="Website access" className="h-full space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div><p className="text-[10px] font-bold uppercase tracking-widest text-indigo-600">Permissions</p><h2 className="mt-1 text-lg font-bold text-slate-900">Website access</h2></div>
      <WebsiteAccessStatus officer={officer} assignments={state.assignments} grants={grants} />
      <p className="text-sm text-slate-500">District editors can publish website changes. Local contributors can preview WCM content but cannot save changes. Changing access does not change officer roles.</p>
      {message && <p role="status" className="text-sm text-indigo-700">{message}</p>}
      {grants.map(grant => <div key={grant.id} className="space-y-3 rounded-lg border border-slate-200 p-4">
        <p className="text-sm">{grant.permission === 'district-editor' ? 'District editor' : 'Local contributor (read only)'} — {grant.status}</p>
        {grant.status === 'Active' && <ActionForm className="flex flex-wrap gap-3" onSubmit={event => save(event, { type: 'content.revoke', grantId: grant.id, reason })}>
          <input required className={`${demoControl} max-w-sm`} aria-label="Reason for revoking WCM access" placeholder="Reason for revoking access" value={reason} onChange={event => setReason(event.target.value)} />
          <ActionButton disabled={pending} className={demoSecondary}>Revoke WCM access</ActionButton>
        </ActionForm>}
      </div>)}
      <ActionForm className="flex flex-wrap items-end gap-3" onSubmit={event => save(event, { type: 'content.grant', value: { officerId: officer.id, permission } })}>
        <label className="space-y-2 text-sm"><span className="block">Website permission</span><select className={demoControl} value={permission} onChange={event => setPermission(event.target.value)}>
          <option value="district-editor">District editor — edit and publish</option>
          <option value="local-contributor">Local contributor — read only</option>
        </select></label>
        <ActionButton disabled={pending || officer.status !== 'Active'} className={demoButton}>Grant WCM access</ActionButton>
      </ActionForm>
      <p className="text-xs text-slate-500">Granting access replaces any existing active WCM permission for this account. System administrators retain access through their administrator role.</p>
    </section>
  );
}
