'use client';

import { Modal } from '@/components/ui/System';
import { MessageCircle } from 'lucide-react';
import { useRef } from 'react';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
const Chat = dynamic(() => import('./Chat'), {
  loading: () => <p>Opening AI Buddy…</p>
});
export default function ChatLauncher() {
  const ref = useRef<HTMLDialogElement>(null);
  const path = usePathname();
  if (path === '/ai-buddy' || path.startsWith('/complaints')) return null;
  return <>
    <button className="launcher" onClick={() => ref.current?.showModal()}><MessageCircle size={18} aria-hidden />Ask AI Buddy</button>
    <Modal ref={ref} aria-label="Ask AI Buddy">
      <button onClick={() => ref.current?.close()}>Close chat</button>
      <Chat compact />
    </Modal>
  </>;
}
