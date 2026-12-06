'use client';
import dynamic from 'next/dynamic';
import { useEffect,useRef,useState } from 'react';
const Objects=dynamic(()=>import('./CampusObjects'),{ssr:false});
export default function HeroVisual(){
  const ref=useRef<HTMLDivElement>(null),[active,setActive]=useState(false);
  useEffect(()=>{
    const query=window.matchMedia('(min-width:769px) and (prefers-reduced-motion:no-preference)');
    let visible=false;
    function update(){const memory=(navigator as Navigator & {deviceMemory?:number}).deviceMemory;
      setActive(visible && !document.hidden && query.matches && (navigator.hardwareConcurrency||8)>2 && (!memory||memory>=4));}
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update();});
    if(ref.current)observer.observe(ref.current);query.addEventListener('change',update);document.addEventListener('visibilitychange',update);
    return ()=>{observer.disconnect();query.removeEventListener('change',update);document.removeEventListener('visibilitychange',update);};
  },[]);
  return <div className="hero-visual" ref={ref} aria-hidden><div className="book-fallback"><i/><i/><i/></div>{active&&<Objects/>}</div>;
}
