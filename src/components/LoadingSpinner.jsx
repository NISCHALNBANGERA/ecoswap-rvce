export default function LoadingSpinner({ label = 'Loading EcoSwap RVCE...' }) {
  return (
    <div className="spinner-wrap" role="status" aria-live="polite">
      <div className="spinner" />
      <span>{label}</span>
    </div>
  );
}
