import Link from 'next/link';
export default function Missing() {
  return <div className="sheet">
    <h1>Page not found</h1>
    <Link href="/">Open campus directory</Link>
  </div>;
}
