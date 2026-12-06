'use client';
import { useEffect, useState } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
const modes = ['system','light','dark'] as const;
export default function Appearance() {
  const [mode, set] = useState<typeof modes[number]>('system');
  useEffect(() => {
    function sync() {
      let value = 'system';
      try { value = localStorage.getItem('campus.theme') ?? 'system'; } catch {}
      const selected = modes.find(m => m === value) ?? 'system';
      document.documentElement.dataset.appearance = selected;
      set(selected);
    }
    sync(); window.addEventListener('storage',sync); return () => window.removeEventListener('storage',sync);
  }, []);
  const Icon = mode === 'system' ? Monitor : mode === 'dark' ? Moon : Sun;
  const next = modes[(modes.indexOf(mode)+1)%3];
  return <button className="appearance" aria-label={'Theme: '+mode+'. Switch to '+next} title={'Switch to '+next+' theme'} onClick={()=>{
    document.documentElement.dataset.appearance=next; set(next);
    try {localStorage.setItem('campus.theme',next);} catch {}
  }}><Icon size={19} aria-hidden /></button>;
}
