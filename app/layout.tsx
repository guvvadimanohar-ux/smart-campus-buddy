import { GlassHeader, MobileNavigation } from '@/components/ui/Navigation';
import localFont from 'next/font/local';
import Appearance from '@/components/ui/Appearance';
import ChatLauncher from '@/components/portal/ChatLauncher';
import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { viewer } from '@/lib/db/session';
import { logout } from './(auth)/actions';
import './theme.generated.css';
import './globals.css';
import './glass.css';
const geist = localFont({src:'../node_modules/next/dist/next-devtools/server/font/geist-latin.woff2', weight:'100 900', display:'swap'});
export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'SmartCampus Buddy | Student portal',
  description: 'Find course resources, plan your campus week and contact the grievance desk.',
  openGraph: {
    title: 'SmartCampus Buddy',
    description: 'Your campus resource directory.',
    type: 'website'
  }
};
export default async function Layout({
  children
}: {
  children: React.ReactNode;
}) {
  const user = await viewer();
  return <html lang="en">
    <body className={geist.className}>
      <a className="skip" href="#content">Skip to content</a>
      <GlassHeader>
        <nav className="rail">
          <Link className="brand" href="/"><Image src="/campus-mark.png" alt="" width={28} height={28}/>SmartCampus Buddy</Link>
          <Link className="wide" href="/#directory">Directory</Link>
          <Link className="wide" href="/complaints">Grievance desk</Link>
          <Appearance />
          {user ? <>
            <Link href="/dashboard">Dashboard</Link>
            <form action={logout}>
              <button>Log out</button>
            </form>
          </> : <Link className="button" href="/login">Log in ↗</Link>}
        </nav>
      </GlassHeader>
      <main id="content">{children}</main>
      {user && <ChatLauncher />}
      <footer>
        <div className="rail">
          <strong>SmartCampus Buddy</strong>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/cookies">Cookies</Link>
        </div>
      </footer>
      <MobileNavigation />
    </body>
  </html>;
}
