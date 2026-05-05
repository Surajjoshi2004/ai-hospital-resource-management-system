import React, { useState } from 'react';
import { LogIn, LogOut } from 'lucide-react';
import { useHospitalStore } from '../store/useHospitalStore.js';

export default function AuthPanel() {
  const { user, login, logout } = useHospitalStore();
  const [email, setEmail] = useState('admin@hospital.local');
  const [password, setPassword] = useState('Admin123!');
  const [error, setError] = useState('');

  if (user) {
    return (
      <div className="flex items-center gap-2">
        <span className="hidden text-sm text-slate-600 dark:text-slate-300 sm:inline">{user.name}</span>
        <button aria-label="Sign out" className="grid h-10 w-10 place-items-center rounded border border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-800" onClick={logout}>
          <LogOut size={18} />
        </button>
      </div>
    );
  }

  return (
    <form
      className="hidden items-center gap-2 md:flex"
      onSubmit={async (event) => {
        event.preventDefault();
        setError('');
        try {
          await login(email, password);
        } catch {
          setError('Sign-in failed');
        }
      }}
    >
      <input className="h-10 w-48 rounded border border-slate-300 px-3 text-sm text-slate-900" value={email} onChange={(event) => setEmail(event.target.value)} aria-label="Email" />
      <input className="h-10 w-32 rounded border border-slate-300 px-3 text-sm text-slate-900" value={password} onChange={(event) => setPassword(event.target.value)} type="password" aria-label="Password" />
      <button aria-label="Sign in" className="grid h-10 w-10 place-items-center rounded bg-clinical text-white">
        <LogIn size={18} />
      </button>
      {error && <span className="text-sm text-rose-600">{error}</span>}
    </form>
  );
}
