import { useEffect, useRef, useState, type ReactNode } from "react";
import { Menu, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useScrollDepth } from "./use-scroll-depth";
import { useReveal } from "./use-reveal";
import { cn } from "@/lib/utils";

export type WorkspaceNav = { id: string; label: string; icon: ReactNode };
export function WorkspaceShell({ nav, active, onNavigate, actions, children, compact }: { compact?: boolean; nav: WorkspaceNav[]; active: string; onNavigate: (id:string)=>void; actions?: ReactNode; children: ReactNode }) {
 const root = useRef<HTMLDivElement>(null);
 const content = useRef<HTMLDivElement>(null);
 useScrollDepth(root, active);
 useReveal(content, active);
 const pendingNav = useRef<string | null>(null);
 const [open,setOpen]=useState(false);
 const [lightPaused,setLightPaused]=useState(false);
 useEffect(()=>{
  const sync=()=>{if(root.current)root.current.dataset.lightHidden=String(document.hidden);};
  sync();document.addEventListener("visibilitychange",sync);
  return()=>document.removeEventListener("visibilitychange",sync);
 },[]);
 const links=<nav aria-label="工作空间导航" className="space-y-1">{nav.map(item=><button key={item.id} onClick={()=>{if(open){pendingNav.current=item.id;setOpen(false)}else onNavigate(item.id);}} aria-current={active===item.id?"page":undefined} className={cn("crease-nav flex min-h-11 w-full items-center gap-3 rounded-xl px-4 text-left text-sm transition-colors",active===item.id?"bg-primary text-primary-foreground":"text-muted-foreground hover:bg-accent hover:text-accent-foreground")}>{item.icon}{item.label}</button>)}</nav>;
 return <div ref={root} data-compact={compact} data-light-paused={lightPaused} className="crease-canvas crease-workspace crease-parallax min-h-dvh"><div className="crease-scroll-backdrop" aria-hidden="true"><div className="crease-depth-far" data-background-depth="0.65" /><div className="crease-depth-near" data-background-depth="0.3" /></div><div className={compact?"mx-auto max-w-[1440px]":"mx-auto grid min-h-dvh max-w-[1800px] lg:grid-cols-[208px_minmax(0,1fr)]"}>{!compact && <aside className="crease-rail hidden border-r border-border/60 px-4 py-7 lg:block"><div className="sticky top-7 max-h-[calc(100dvh-56px)] overflow-y-auto"><button onClick={()=>onNavigate(nav[0].id)} className="mb-7 px-4 font-display text-xl font-semibold tracking-widest">CREASE<span className="text-primary">.</span></button><p className="mb-4 px-4 text-xs tracking-widest text-muted-foreground">工作空间</p>{links}<div className="mt-7 border-t px-4 pt-6"><p className="text-xs leading-6 text-muted-foreground">可复用设计资产<br />主题 · 组件 · 页面 · 形象</p><a href="../index.html#system" className="mt-4 flex min-h-11 items-center gap-2 text-sm text-accent-foreground">设计规范</a></div></div></aside>}<div className="min-w-0"><header className="crease-toolbar flex min-h-20 flex-wrap items-center justify-between gap-2 border-b border-border/60 px-4 backdrop-blur-xl sm:px-8"><div className="flex items-center gap-2"><Button variant="ghost" size="icon" aria-label="打开导航" className={compact?"":"lg:hidden"} onClick={()=>setOpen(true)}><Menu /></Button>{compact?<span className="crease-wordmark">CREASE<span>.</span></span>:<span className="text-sm font-medium lg:hidden">CREASE</span>}<span className={compact?"hidden":"hidden text-sm text-muted-foreground lg:inline"}>设计资产 <span className="mx-2 text-border">/</span> {nav.find(item=>item.id===active)?.label}</span></div><div className="flex items-center gap-1 sm:gap-2"><Button variant="ghost" size="icon" className="motion-reduce:hidden" aria-label={lightPaused?"播放背景流光":"暂停背景流光"} title={lightPaused?"播放背景流光":"暂停背景流光"} aria-pressed={lightPaused} onClick={()=>setLightPaused(!lightPaused)}>{lightPaused?<Play />:<Pause />}</Button>{actions}</div></header><main className="p-4 py-7 sm:p-8 xl:p-10"><div key={active} ref={content} className={compact?undefined:"crease-reveal"}>{children}</div></main><footer className="flex flex-wrap justify-between gap-2 border-t border-border/60 px-4 py-5 text-xs text-muted-foreground sm:px-8"><span>CREASE / 白是场域，红是方向。</span><span>可交互模板 · 本地演示数据</span></footer></div></div><Dialog open={open} onOpenChange={setOpen}><DialogContent onCloseAutoFocus={event=>{
   if(pendingNav.current){
     event.preventDefault();
     onNavigate(pendingNav.current);
     pendingNav.current=null;
   }
 }} className="max-h-[90dvh] overflow-y-auto"><DialogHeader><DialogTitle>CREASE 工作空间</DialogTitle><DialogDescription>选择一个模板或组件场景。</DialogDescription></DialogHeader>{links}{compact && <a className="flex min-h-11 items-center px-4 text-sm" href="../index.html#system">设计规范</a>}</DialogContent></Dialog></div>;
}
