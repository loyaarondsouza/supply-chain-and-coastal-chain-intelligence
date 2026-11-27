import { useState } from 'react';
import { ConfirmDialog } from '../../components/common/Modal.jsx';
import { Button, PageHeader, Panel, Segmented } from '../../components/common/ui.jsx';
import { usePort } from '../../context/PortContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';

export default function Settings() {
  const { settings, setSettings, reset, notify } = usePort();
  const { theme, setTheme } = useTheme();
  const [threshold, setThreshold] = useState(String(settings.storageThreshold));
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(false);
  const save = (e) => {
    e.preventDefault();
    const n = Number(threshold);
    if (!(n >= 50 && n <= 99)) { setError('Enter a percentage from 50 to 99.'); return; }
    setSettings({ ...settings, storageThreshold: n });
    notify('Alert threshold saved');
  };

  return (
    <div className="max-w-2xl space-y-4">
      <PageHeader title="Settings" description="These apply to this browser only." />
      <Panel title="Appearance">
        <Segmented label="Theme" value={theme} onChange={setTheme} options={[['light', 'Light'], ['dark', 'Dark']]} />
      </Panel>
      <Panel title="Live simulation">
        <label className="flex items-center gap-2"><input type="checkbox" checked={settings.simulate} onChange={(e) => setSettings({ ...settings, simulate: e.target.checked })} /> Simulate vessel movement, berth changes and cargo handling</label>
        <label className="mt-3 block">Update every<br />
          <select className="field !w-40" value={settings.interval} onChange={(e) => setSettings({ ...settings, interval: Number(e.target.value) })}>
            {[3, 5, 10, 30].map((s) => <option key={s} value={s}>{s} seconds</option>)}
          </select>
        </label>
      </Panel>
      <Panel title="Alerts">
        <form onSubmit={save} noValidate>
          <label htmlFor="threshold" className="block">Warn when storage reaches (%)</label>
          <div className="flex gap-2">
            <input id="threshold" type="number" className="field !w-28" value={threshold} aria-invalid={Boolean(error)} onChange={(e) => { setThreshold(e.target.value); setError(''); }} />
            <Button type="submit" variant="primary">Save threshold</Button>
          </div>
          {error && <p role="alert" className="mt-1 text-critical">{error}</p>}
        </form>
      </Panel>
      <Panel title="Sample data">
        <p className="mb-2 text-muted">Replace every record at all ports with a fresh sample set dated from now.</p>
        <Button variant="danger" onClick={() => setConfirm(true)}>Restore sample data</Button>
      </Panel>
      {confirm && <ConfirmDialog title="Restore sample data" message="All changes you have made will be lost." confirmLabel="Restore sample data" onClose={() => setConfirm(false)} onConfirm={reset} />}
    </div>
  );
}
