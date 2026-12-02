'use client';

import { useSyncExternalStore, useState, type FormEvent } from 'react';
import { BarChart3, Leaf, LogIn, ShoppingBasket, Sprout, Store } from 'lucide-react';
import { photos } from '@/data/demo';

export type Role = 'retailer' | 'customer';
export type DemoAccount = { name: string; email: string; role: Role };
type Screen = 'home' | 'login' | 'register';

const accountsKey = 'retail360.demo.accounts';
const sessionKey = 'retail360.demo.session';
const demoPassword = 'Retail360Demo!';
const examples: Record<Role, DemoAccount> = {
  retailer: { name: 'Demo Retailer', email: 'retailer@retail360.example', role: 'retailer' },
  customer: { name: 'Demo Customer', email: 'customer@retail360.example', role: 'customer' },
};

function isAccount(value: unknown): value is DemoAccount {
  if (!value || typeof value !== 'object') return false;
  const account = value as Partial<DemoAccount>;
  return typeof account.name === 'string' && typeof account.email === 'string' &&
    (account.role === 'retailer' || account.role === 'customer');
}

function readAccounts(): DemoAccount[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(accountsKey) ?? '[]');
    return Array.isArray(data) ? data.filter(isAccount) : [];
  } catch {
    return [];
  }
}

const sessionChanged = 'retail360-demo-session-changed';
function subscribe(callback: () => void) {
  window.addEventListener(sessionChanged, callback);
  return () => window.removeEventListener(sessionChanged, callback);
}
function getSession() {
  try { return sessionStorage.getItem(sessionKey); } catch { return null; }
}
function readSession(serialized: string | null): DemoAccount | null {
  try {
    const value: unknown = JSON.parse(serialized ?? 'null');
    return isAccount(value) ? value : null;
  } catch {
    return null;
  }
}
function setSession(account: DemoAccount | null) {
  if (account) sessionStorage.setItem(sessionKey, JSON.stringify(account));
  else sessionStorage.removeItem(sessionKey);
  window.dispatchEvent(new Event(sessionChanged));
}

export function PublicHome({ renderWorkspace }: {
  renderWorkspace: (account: DemoAccount, onSignOut: () => void) => React.ReactNode;
}) {
  const session = useSyncExternalStore(subscribe, getSession, () => null);
  const [screen, setScreen] = useState<Screen>('home');
  const [role, setRole] = useState<Role>('customer');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const account = readSession(session);

  function navigate(next: Screen, nextRole = role) {
    setScreen(next);
    setRole(nextRole);
    setEmail('');
    setPassword('');
    setError('');
    window.scrollTo(0, 0);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    const address = email.trim().toLowerCase();
    const accounts = readAccounts();
    const existing = [...Object.values(examples), ...accounts].find(item => item.email === address);
    if (password !== demoPassword) {
      setError('Enter the demo password shown below.');
      return;
    }
    if (screen === 'login') {
      if (!existing) {
        setError('Demo account not found. Create an account or use one of the samples below.');
        return;
      }
      try { setSession(existing); window.scrollTo(0, 0); }
      catch { setError('Enable browser storage to sign in to the demo.'); }
      return;
    }
    if (existing) {
      setError('This demo email is already registered. Use the sign-in form instead.');
      return;
    }
    const name = String(new FormData(event.currentTarget).get('name') ?? '').trim();
    if (!name) {
      setError('Enter a demo display name.');
      return;
    }
    try {
      const newAccount = { name, email: address, role };
      localStorage.setItem(accountsKey, JSON.stringify([...accounts, newAccount]));
      setSession(newAccount);
      window.scrollTo(0, 0);
    } catch {
      setError('Enable browser storage to register a demo account.');
    }
  }

  if (account) return renderWorkspace(account, () => { navigate('home'); setSession(null); });

  return (
    <div className="public-site">
      <header className="public-header">
        <button className="public-brand" onClick={() => navigate('home')}><Sprout size={27} /> Retail360</button>
        <nav aria-label="Account navigation">
          <button className="button secondary" onClick={() => navigate('login')}>Sign in</button>
          <button className="button" onClick={() => navigate('register')}>Create account</button>
        </nav>
      </header>
      {screen === 'home' ? (
        <main className="public-main">
          <section className="public-hero">
            <div className="public-hero-copy">
              <span className="eyebrow"><Store size={16} /> NEIGHBORHOOD RETAIL</span>
              <h1>Shop local.<br />Run your shop smarter.</h1>
              <p>Compare grocery prices and find nearby offers. Run your shop with clearer inventory, sales, and credit records.</p>
              <div className="public-actions">
                <button className="button" onClick={() => navigate('register', 'customer')}><ShoppingBasket size={18} /> Join as a customer</button>
                <button className="button secondary" onClick={() => navigate('register', 'retailer')}><Store size={18} /> Join as a retailer</button>
              </div>
            </div>
            <div className="public-hero-photo">
              <img src={photos.market} alt="Fresh vegetables on display at a grocery market" />
              <span><Leaf size={17} /> Fresh finds from neighborhood shops</span>
            </div>
          </section>
          <section className="public-roles" aria-label="Explore by role">
            <article><div className="icon-tile sage"><ShoppingBasket size={22} /></div><h2>For customers</h2><p>Compare baskets, find nearby stores, and discover discounted groceries with FreshDeal.</p></article>
            <article><div className="icon-tile peach"><BarChart3 size={22} /></div><h2>For retailers</h2><p>Track stock, review expiry alerts, and manage customer credit with Smart Baki.</p></article>
          </section>
        </main>
      ) : (
        <main className="public-main auth-main">
          <section className="auth-card" aria-labelledby="auth-heading">
            <span className="icon-tile sage"><LogIn size={22} /></span>
            <h1 id="auth-heading">{screen === 'login' ? 'Sign in to Retail360' : 'Create a demo account'}</h1>
            <p>Use a fictional email and the shared demo password. Everything stays in this browser.</p>
            <form className="form" onSubmit={submit}>
              {screen === 'register' && (
                <>
                  <fieldset className="auth-roles">
                    <legend>Choose your role</legend>
                    {(['customer', 'retailer'] as const).map(option => (
                      <label key={option}>
                        <input type="radio" name="role" value={option} checked={role === option} onChange={() => setRole(option)} />
                        {option === 'customer' ? <ShoppingBasket size={17} /> : <Store size={17} />}
                        {option === 'customer' ? 'Customer' : 'Retailer'}
                      </label>
                    ))}
                  </fieldset>
                  <label>Display name<input name="name" required maxLength={60} autoComplete="off" placeholder="e.g. Demo Shopper" /></label>
                </>
              )}
              <label>Demo email<input type="email" autoComplete="off" required value={email} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" maxLength={254} /></label>
              <label>Demo password<input type="password" autoComplete="off" required value={password} onChange={event => setPassword(event.target.value)} /></label>
              {error && <p className="auth-error" role="alert">{error}</p>}
              <button className="button full" type="submit">{screen === 'login' ? 'Sign in' : 'Create demo account'}</button>
            </form>
            <div className="auth-examples">
              <span>Demo password <code>{demoPassword}</code></span>
              <button type="button" className="text-button" onClick={() => setPassword(demoPassword)}>Fill password</button>
              {screen === 'login' && Object.entries(examples).map(([key, sample]) => (
                <button type="button" key={key} className="auth-sample" onClick={() => { setEmail(sample.email); setPassword(demoPassword); setError(''); }}>
                  <strong>{key === 'retailer' ? 'Use retailer demo' : 'Use customer demo'}</strong><span>{sample.email}</span>
                </button>
              ))}
            </div>
            <button className="text-button" onClick={() => navigate(screen === 'login' ? 'register' : 'login')}>
              {screen === 'login' ? 'Create a new demo account' : 'Already registered? Sign in'}
            </button>
          </section>
        </main>
      )}
      <footer className="public-footer"><span><Sprout size={16} /> Retail360</span><span>Frontend demo · Fictional accounts and sample prices</span></footer>
    </div>
  );
}

