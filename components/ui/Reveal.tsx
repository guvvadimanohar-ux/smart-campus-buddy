'use client';
import { motion, useReducedMotion } from 'framer-motion';
import { useEffect,useRef,useState, type ReactNode } from 'react';
export function Reveal({children}:{children:ReactNode}){
  const reduce=useReducedMotion();
  return <motion.div initial={false} whileInView={reduce?{}:{y:[8,0],opacity:[.85,1]}} viewport={{once:true}}>{children}</motion.div>;
}
export function Tilt({children}:{children:ReactNode}){
  return <div className="tilt" onPointerMove={e=>{
    if(e.pointerType!=='mouse'||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
    const el=e.currentTarget,rect=el.getBoundingClientRect();el.style.transform='perspective(700px) rotateX('+((.5-(e.clientY-rect.top)/rect.height)*5)+'deg) rotateY('+(((e.clientX-rect.left)/rect.width-.5)*5)+'deg)';
  }} onPointerLeave={e=>{e.currentTarget.style.transform='';}}>{children}</div>;
}
export function Count({value}:{value:number}){
  const ref=useRef<HTMLSpanElement>(null),[number,setNumber]=useState(value);
  useEffect(()=>{if(!ref.current||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
    let frame=0;const observer=new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)return;observer.disconnect();const start=performance.now();
      function tick(t:number){const p=Math.min(1,(t-start)/500);setNumber(Math.round(value*p));if(p<1)frame=requestAnimationFrame(tick);}frame=requestAnimationFrame(tick);});observer.observe(ref.current);
    return ()=>{observer.disconnect();cancelAnimationFrame(frame);};},[value]);
  return <span ref={ref} aria-label={String(value)}>{number}</span>;
}
