// Simple payment marks drawn in each brand's colours for the checkout mockup.
// Swap in the official logo files from each provider's press kit before launch.

export function BkashMark() {
  return (
    <svg viewBox="0 0 72 24" className="pay-mark" role="img" aria-label="bKash">
      <path d="M4 5l9 3-3 10z" fill="#E2136E" /><path d="M13 8l6-4-4 9z" fill="#D12053" opacity="0.85" />
      <text x="22" y="17" fill="#E2136E" fontFamily="Arial, sans-serif" fontWeight="800" fontSize="13" letterSpacing="-0.3">bKash</text>
    </svg>
  );
}

export function NagadMark() {
  return (
    <svg viewBox="0 0 72 24" className="pay-mark" role="img" aria-label="Nagad">
      <defs><linearGradient id="nagad-g" x1="0" x2="1"><stop offset="0" stopColor="#F6921E" /><stop offset="1" stopColor="#EC1C24" /></linearGradient></defs>
      <circle cx="11" cy="12" r="8" fill="url(#nagad-g)" /><path d="M7.5 15.5V9l7 6.5V9" stroke="#fff" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <text x="23" y="17" fill="#EC1C24" fontFamily="Arial, sans-serif" fontWeight="800" fontSize="13">Nagad</text>
    </svg>
  );
}

export function VisaMark() {
  return (
    <svg viewBox="0 0 44 24" className="pay-mark pay-mark--sm" role="img" aria-label="Visa">
      <text x="3" y="17" fill="#1A1F71" fontFamily="Arial, sans-serif" fontWeight="900" fontStyle="italic" fontSize="14" letterSpacing="0.5">VISA</text>
    </svg>
  );
}

export function MastercardMark() {
  return (
    <svg viewBox="0 0 34 24" className="pay-mark pay-mark--sm" role="img" aria-label="Mastercard">
      <circle cx="13" cy="12" r="8" fill="#EB001B" /><circle cx="21" cy="12" r="8" fill="#F79E1B" />
      <path d="M17 5.07a8 8 0 0 1 0 13.86 8 8 0 0 1 0-13.86z" fill="#FF5F00" />
    </svg>
  );
}
