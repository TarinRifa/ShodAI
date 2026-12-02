'use client';

import { useState, useSyncExternalStore } from 'react';
import { ClipboardList, Plus } from 'lucide-react';
import type { Product } from '@/data/demo';

type StockRequest = {
  id: string;
  productName: string;
  unit: string;
  quantity: number;
  status: 'open' | 'cancelled';
};

const changedEvent = 'retail360:stock-requests-changed';

function subscribe(callback: () => void) {
  window.addEventListener(changedEvent, callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener(changedEvent, callback);
    window.removeEventListener('storage', callback);
  };
}

export function useStockRequests(email: string) {
  const key = `retail360.demo.stock-requests.${email.toLowerCase()}`;
  const snapshot = useSyncExternalStore(subscribe, () => {
    try { return localStorage.getItem(key) ?? '[]'; } catch { return '[]'; }
  }, () => '[]');
  const [temporary, setTemporary] = useState<StockRequest[] | null>(null);
  const requests = temporary ?? parseRequests(snapshot);

  function save(update: (previous: StockRequest[]) => StockRequest[]) {
    try {
      const next = update(temporary ?? parseRequests(localStorage.getItem(key) ?? '[]'));
      localStorage.setItem(key, JSON.stringify(next));
      setTemporary(null);
      window.dispatchEvent(new Event(changedEvent));
    } catch {
      setTemporary(update(requests));
    }
  }

  return {
    requests,
    add(product: Product, quantity: number) {
      const request: StockRequest = {
        id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        productName: product.name,
        unit: product.unit,
        quantity,
        status: 'open',
      };
      save(previous => [request, ...previous]);
    },
    cancel(id: string) {
      save(previous => previous.map(request => request.id === id ? { ...request, status: 'cancelled' } : request));
    },
  };
}

function parseRequests(value: string): StockRequest[] {
  try {
    const data: unknown = JSON.parse(value);
    if (!Array.isArray(data)) return [];
    return data.filter((item): item is StockRequest => item && typeof item === 'object' &&
      typeof item.id === 'string' && typeof item.productName === 'string' && typeof item.unit === 'string' &&
      typeof item.quantity === 'number' && (item.status === 'open' || item.status === 'cancelled'));
  } catch {
    return [];
  }
}

function quantityLabel(quantity: number, unit: string) {
  const plurals: Record<string, string> = { litre: 'litres', loaf: 'loaves', bunch: 'bunches', pack: 'packs' };
  return `${quantity.toLocaleString('en-IN')} ${quantity === 1 ? unit : (plurals[unit] ?? unit)}`;
}

export function StockRequestForm({ products, onCreate }: {
  products: Product[];
  onCreate: (product: Product, quantity: number) => void;
}) {
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState('');
  const product = products.find(item => String(item.id) === productId);
  const amount = Number(quantity);
  const valid = product && /^\d+(\.\d{1,2})?$/.test(quantity) && amount >= 0.01 && amount <= 100000;

  return (
    <form className="form" onSubmit={event => {
      event.preventDefault();
      if (product && valid) onCreate(product, amount);
    }}>
      <p>Record the stock your shop needs. Requests stay in this browser for the demo.</p>
      <label>Product
        <select required value={productId} onChange={event => setProductId(event.target.value)}>
          <option value="">Select a product</option>
          {products.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>
      <label>Quantity needed{product ? ` (${product.unit})` : ''}
        <input type="number" min="0.01" max="100000" step="0.01" required value={quantity} onChange={event => setQuantity(event.target.value)} placeholder="e.g. 6" />
      </label>
      {valid && <p className="info-box" aria-live="polite">You need {quantityLabel(amount, product.unit)} of {product.name}.</p>}
      <button type="submit" className="button full" disabled={!valid}><Plus size={16} /> Create request</button>
    </form>
  );
}

export function MyStockRequests({ requests, onCancel }: {
  requests: StockRequest[];
  onCancel: (id: string) => void;
}) {
  return (
    <section className="card stock-requests" aria-labelledby="my-stock-requests">
      <div className="section-heading"><h3 id="my-stock-requests">My Requests</h3><span>{requests.filter(request => request.status === 'open').length} open</span></div>
      {requests.length === 0 ? (
        <div className="stock-request-empty"><ClipboardList size={19} /><p>Your shop’s requests will appear here.</p></div>
      ) : (
        <ul className="stock-request-list">
          {requests.map(request => (
            <li key={request.id}>
              <div><strong>{request.productName}</strong><p>You need {quantityLabel(request.quantity, request.unit)}</p></div>
              <span className={`pill ${request.status === 'open' ? 'green' : 'neutral'}`}>{request.status === 'open' ? 'Open · Demo' : 'Cancelled'}</span>
              {request.status === 'open' && <button type="button" className="button secondary compact" onClick={() => onCancel(request.id)}>Cancel request</button>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
