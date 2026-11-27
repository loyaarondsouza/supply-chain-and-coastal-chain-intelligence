import { useState } from 'react';
import { Waves } from 'lucide-react';
import { Button } from '../common/ui.jsx';
import { useSession } from '../../context/PortContext.jsx';

/** Demo sign-in only. Replace with real authentication from the backend. */
export default function SignedOut() {
  const { user, setUser, setSignedIn } = useSession();
  const [email, setEmail] = useState(user.email);
  const [error, setError] = useState('');
  const submit = (e) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) { setError('Enter a valid email address.'); return; }
    setUser({ ...user, email });
    setSignedIn(true);
  };
  return (
    <main className="flex min-h-dvh items-center justify-center bg-nav p-4">
      <form onSubmit={submit} noValidate className="w-full max-w-sm rounded-md border border-line bg-surface p-6">
        <Waves size={28} className="text-accent" aria-hidden />
        <h1 className="mt-2 text-xl font-semibold">Coastal Chain Intelligence</h1>
        <p className="text-muted">You are logged out of the Port Authority console.</p>
        <label htmlFor="email" className="mt-4 mb-1 block font-medium">Work email</label>
        <input id="email" type="email" className="field" value={email} aria-invalid={Boolean(error)} onChange={(e) => { setEmail(e.target.value); setError(''); }} />
        {error && <p role="alert" className="mt-1 text-critical">{error}</p>}
        <Button type="submit" variant="primary" className="mt-4 w-full">Sign in</Button>
        <p className="mt-2 text-xs text-muted">Demonstration sign-in. No password is checked.</p>
      </form>
    </main>
  );
}
