'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { DEMO_PASSWORD, sampleAccounts } from '@/lib/mock-data';
import { useDemo } from '@/lib/store';
import type { Role } from '@/lib/types';

const homeFor = (role: Role) => (role === 'retailer' ? '/retailer' : '/shop');

export default function SignIn() {
  const { account, signIn, register, signOut } = useDemo();
  const router = useRouter();
  const [mode, setMode] = useState<'signin' | 'register'>('signin');
  const [role, setRole] = useState<Role>('retailer');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  // /signin#retailer or #customer preselects the sample account for that side.
  useEffect(() => {
    const r = window.location.hash.slice(1);
    if (r === 'retailer' || r === 'customer') { setRole(r); setEmail(sampleAccounts[r].email); setPassword(DEMO_PASSWORD); }
  }, []);

  function submit(e: FormEvent) {
    e.preventDefault();
    const result = mode === 'signin' ? signIn(email, password) : register(name, email, password, role);
    if (typeof result === 'string') { setError(result); return; }
    router.push(homeFor(result.role));
  }

  function pickSample(r: Role) {
    setMode('signin'); setRole(r); setEmail(sampleAccounts[r].email); setPassword(DEMO_PASSWORD); setError('');
  }

  return (
    <main className="container grid min-h-dvh content-start gap-10 py-6">
      <nav className="site-nav" aria-label="Site">
        <Link href="/" className="brand" aria-label="Retail360 home"><span className="brand__mark">R</span>Retail360</Link>
      </nav>
      <div className="mx-auto grid w-full max-w-[1040px] items-start gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section aria-labelledby="signin-title">
          <h1 id="signin-title" className="h-section">{mode === 'signin' ? 'Pick a side of the counter.' : 'Make a demo account.'}</h1>
          <p className="lead mt-4">Accounts are fictional and live in this browser only. The password is shared and public.</p>
          {account && (
            <div className="panel mt-8 grid gap-3">
              <p>You are signed in as <strong>{account.name}</strong> ({account.role === 'retailer' ? 'shop owner' : 'shopper'}).</p>
              <div className="flex flex-wrap gap-2">
                <Link className="btn btn--ink" href={homeFor(account.role)}>Open my workspace</Link>
                <button type="button" className="btn" onClick={signOut}>Sign out</button>
              </div>
            </div>
          )}
          <div className="mt-8 grid gap-3">
            <p className="font-bold">Sample accounts</p>
            {(['retailer', 'customer'] as const).map(r => (
              <button key={r} type="button" className="diecut lift flex items-center justify-between gap-4 p-4 text-left" onClick={() => pickSample(r)} aria-pressed={mode === 'signin' && email === sampleAccounts[r].email}>
                <span>
                  <strong className="block text-lg">{r === 'retailer' ? 'Shop owner' : 'Shopper'}: {sampleAccounts[r].name}</strong>
                  <span className="muted text-sm">{sampleAccounts[r].email}</span>
                </span>
                <span className={`tag ${r === 'retailer' ? 'fill-pink' : 'fill-lime'}`}>{r === 'retailer' ? 'Nabil Store' : 'Mohammadpur'}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="diecut p-6" aria-label={mode === 'signin' ? 'Sign in form' : 'Create account form'}>
          <div className="mb-6 flex gap-2" role="group" aria-label="Form">
            <button type="button" className="chip" aria-pressed={mode === 'signin'} onClick={() => { setMode('signin'); setError(''); }}>Sign in</button>
            <button type="button" className="chip" aria-pressed={mode === 'register'} onClick={() => { setMode('register'); setEmail(''); setError(''); }}>Create account</button>
          </div>
          <form className="grid gap-4" onSubmit={submit} noValidate>
            {mode === 'register' && <>
              <fieldset className="m-0 grid gap-2 border-0 p-0">
                <legend className="mb-2 text-sm font-bold">I am a</legend>
                <div className="flex flex-wrap gap-2">
                  {(['retailer', 'customer'] as const).map(r => (
                    <button key={r} type="button" className="chip" aria-pressed={role === r} onClick={() => setRole(r)}>{r === 'retailer' ? 'Shop owner' : 'Shopper'}</button>
                  ))}
                </div>
              </fieldset>
              <label className="field">Display name<input className="input" name="name" autoComplete="off" maxLength={60} value={name} onChange={e => setName(e.target.value)} placeholder="Rina Khatun" /></label>
            </>}
            <label className="field">Demo email<input className="input" type="email" name="email" autoComplete="off" maxLength={254} required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" /></label>
            <label className="field">Demo password<input className="input" type="password" name="password" autoComplete="off" required value={password} onChange={e => setPassword(e.target.value)} /></label>
            <p className="min-h-[1lh] text-sm" role="alert">{error && <span className="error-text">{error}</span>}</p>
            <button type="submit" className="btn btn--primary btn--lg justify-self-start">{mode === 'signin' ? 'Sign in' : 'Create and enter'}</button>
          </form>
          <hr className="rule my-6" />
          <p className="text-sm">Demo password: <code className="font-bold">{DEMO_PASSWORD}</code> <button type="button" className="btn btn--quiet" onClick={() => setPassword(DEMO_PASSWORD)}>Fill it in</button></p>
        </section>
      </div>
    </main>
  );
}
