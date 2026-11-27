import { useState } from 'react';
import { Moon, Pencil, Plus, RotateCcw, Sun, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useTheme } from '../../context/ThemeContext';
import { Badge, Button, Card, Field, PageHeader, Select } from '../../components/common/ui';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { portName } from '../../data/ports';
import { fmtDate, uid } from '../../utils/format';

const ROLES = ['Admin', 'Cargo Manager', 'Viewer'];
const email = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

export default function Settings() {
  const { company, employees, user, cargo, shipments, requests, can, saveCompany, saveEmployee, deleteEmployee, resetDemo } = useApp();
  const { theme, toggle } = useTheme();
  const [form, setForm] = useState(company);
  const [err, setErr] = useState({});
  const [saved, setSaved] = useState(false);
  const [emp, setEmp] = useState(null);
  const [empErr, setEmpErr] = useState({});
  const [confirmReset, setConfirmReset] = useState(false);
  const admin = can('manage-users');
  const set = (k) => (e) => { setSaved(false); setForm((s) => ({ ...s, [k]: e.target.value })); };

  const saveProfile = () => {
    const e = {};
    if (form.name.trim().length < 3) e.name = 'Enter the company name.';
    if (!form.location.trim()) e.location = 'Enter the company location.';
    if (form.gstin && !/^[0-9A-Z]{15}$/.test(form.gstin.trim())) e.gstin = 'GSTIN has 15 letters and digits.';
    if (!email(form.email)) e.email = 'Enter a valid email address.';
    if (!/^\+?[0-9 ()-]{8,16}$/.test(form.phone)) e.phone = 'Enter a valid phone number.';
    setErr(e);
    if (!Object.keys(e).length) { saveCompany({ ...form, name: form.name.trim() }); setSaved(true); }
  };
  const saveEmp = () => {
    const e = {};
    if (emp.name.trim().length < 2) e.name = 'Enter a name.';
    if (!email(emp.email)) e.email = 'Enter a valid email address.';
    else if (employees.some((x) => x.id !== emp.id && x.email === emp.email)) e.email = 'This email is already on your team.';
    if (emp.id === user.id && emp.role !== 'Admin') e.role = 'You cannot remove your own Admin role.';
    setEmpErr(e);
    if (!Object.keys(e).length) { saveEmployee({ ...emp, name: emp.name.trim() }); setEmp(null); }
  };

  const empCols = [
    { key: 'name', label: 'Name' }, { key: 'email', label: 'Email' },
    { key: 'role', label: 'Role', render: (e) => <Badge tone={e.role === 'Admin' ? 'info' : 'neutral'}>{e.role}</Badge> },
    { key: 'actions', label: '', sortable: false, render: (e) => admin && (
      <div className="flex gap-1">
        <Button size="sm" variant="ghost" icon={Pencil} aria-label={`Edit ${e.name}`} onClick={() => { setEmpErr({}); setEmp(e); }} />
        {e.id !== user.id && <Button size="sm" variant="ghost" icon={Trash2} aria-label={`Remove ${e.name}`} onClick={() => deleteEmployee(e.id)} />}
      </div>) },
  ];
  const input = (k, label) => <Field label={label} error={err[k]}><input className={`input ${err[k] ? 'input-error' : ''}`} value={form[k]} onChange={set(k)} /></Field>;

  return (
    <>
      <PageHeader title="Settings" subtitle="Company profile, team access and preferences." />
      <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          <Card title="Company profile">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">{input('name', 'Company name')}</div>
              {input('location', 'Location')}{input('gstin', 'GSTIN (optional)')}{input('email', 'Contact email')}{input('phone', 'Contact phone')}
            </div>
            <div className="mt-4 flex items-center gap-3"><Button onClick={saveProfile} disabled={!can('edit-company')}>Save profile</Button>{saved && <span role="status" className="text-sm text-success">Profile saved.</span>}{!can('edit-company') && <span className="text-sm text-muted">Your role cannot edit the profile.</span>}</div>
          </Card>
          <Card title="Authorized employees and roles" pad={false}
            action={admin && <Button size="sm" icon={Plus} onClick={() => { setEmpErr({}); setEmp({ id: uid('U'), name: '', email: '', role: 'Viewer' }); }}>Add employee</Button>}>
            <DataTable columns={empCols} rows={employees} emptyTitle="No employees" />
          </Card>
          {!admin && <p className="text-sm text-muted">Only Admins can add, edit or remove employees.</p>}
        </div>
        <div className="space-y-5">
          <Card title="Company history">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Cargo records</dt><dd>{cargo.length}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Requests</dt><dd>{requests.length}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Shipments</dt><dd>{shipments.length}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Delivered</dt><dd>{shipments.filter((s) => s.status === 'Delivered').length}</dd></div>
            </dl>
            <h3 className="mb-2 mt-4 text-sm font-semibold">Latest shipments</h3>
            <ul className="space-y-2 text-sm">{shipments.slice(0, 4).map((s) => <li key={s.id}><span className="font-medium">{s.id}</span> <span className="text-muted">· {portName(s.source).split(' ')[0]} to {portName(s.destination).split(' ')[0]} · {fmtDate(s.departure)}</span></li>)}</ul>
          </Card>
          <Card title="Preferences">
            <Button variant="secondary" icon={theme === 'dark' ? Sun : Moon} onClick={toggle} className="w-full">Switch to {theme === 'dark' ? 'light' : 'dark'} mode</Button>
            <Button variant="secondary" icon={RotateCcw} onClick={() => setConfirmReset(true)} className="mt-3 w-full">Reset demo data</Button>
          </Card>
        </div>
      </div>

      {emp && (
        <Modal title={employees.some((x) => x.id === emp.id) ? 'Edit employee' : 'Add employee'} onClose={() => setEmp(null)} footer={<><Button variant="secondary" onClick={() => setEmp(null)}>Cancel</Button><Button onClick={saveEmp}>Save employee</Button></>}>
          <div className="space-y-4">
            <Field label="Name" error={empErr.name}><input className="input" value={emp.name} onChange={(e) => setEmp({ ...emp, name: e.target.value })} /></Field>
            <Field label="Email" error={empErr.email}><input className="input" value={emp.email} onChange={(e) => setEmp({ ...emp, email: e.target.value })} /></Field>
            <Field label="Role" error={empErr.role}><Select value={emp.role} onChange={(e) => setEmp({ ...emp, role: e.target.value })} options={ROLES} /></Field>
          </div>
        </Modal>
      )}
      {confirmReset && (
        <Modal title="Reset demo data" onClose={() => setConfirmReset(false)} footer={<><Button variant="secondary" onClick={() => setConfirmReset(false)}>Keep my data</Button><Button variant="danger" onClick={() => { resetDemo(); setConfirmReset(false); window.location.reload(); }}>Reset data</Button></>}>
          <p className="text-sm">This replaces all cargo, requests, shipments and notifications with the original sample data.</p>
        </Modal>
      )}
    </>
  );
}
