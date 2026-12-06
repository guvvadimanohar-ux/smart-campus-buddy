'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
export function GlassHeader({children}:{children:ReactNode}) {
  const [compact,set]=useState(false);
  useEffect(()=>{const update=()=>set(scrollY>36);update();window.addEventListener('scroll',update,{passive:true});return ()=>window.removeEventListener('scroll',update);},[]);
  return <header className="glass-header" data-compact={compact}>{children}</header>;
}
export function MobileNavigation(){
  const path=usePathname();
  return <nav className="bottom" aria-label="Mobile navigation">{[['/','Directory'],['/home','My campus'],['/complaints','Grievances']].map(([href,title])=><Link key={href} href={href} aria-current={path===href || (href==='/home' && path==='/dashboard') ? 'page':undefined}>{title}</Link>)}</nav>;
}
