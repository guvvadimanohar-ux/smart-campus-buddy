import type { ComponentProps, ReactNode } from 'react';
export function Button(props: ComponentProps<'button'>) { return <button {...props} />; }
export function Card(props: ComponentProps<'article'>) { return <article {...props} className={'glass-card ' + (props.className ?? '')} />; }
export function Input(props: ComponentProps<'input'>) { return <input {...props} />; }
export function Modal(props: ComponentProps<'dialog'>) { return <dialog {...props} />; }
export function Toast({children}: {children: ReactNode}) { return <p className="status-toast" role="status">{children}</p>; }
export function Badge({children}: {children: ReactNode}) { return <span className="ui-badge">{children}</span>; }
export function Skeleton() { return <div className="sheet" role="status" aria-busy="true">Loading campus records…<div aria-hidden className="skeleton-lines"/></div>; }
export function EmptyState({children}: {children: ReactNode}) { return <p className="empty-state">{children}</p>; }
