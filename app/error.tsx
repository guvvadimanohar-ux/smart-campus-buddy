'use client';

export default function ErrorPage({
  reset
}: {
  reset: () => void;
}) {
  return <div className="sheet">
    <h1>Unable to load this page</h1>
    <p>Your campus service could not complete the request.</p>
    <button onClick={reset}>Try again</button>
  </div>;
}
