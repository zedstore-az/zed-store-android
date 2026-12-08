import React,{useState} from 'react';
import {Bell,CheckCheck,History,ArrowUpRight} from 'lucide-react';

const when=value=>value?new Date(value).toLocaleString('az-AZ'):'—';

export function NotificationPanel({rows,onRead,onReadAll,onOpen,busy}){
  const unread=rows.filter(x=>!x.read_at).length;
  return <section className="panel">
    <div className="toolbar" style={{marginBottom:16}}>
      <div><h2>Bildiriş mərkəzi</h2><p>{unread} oxunmamış bildiriş</p></div>
      <button className="outline" disabled={!unread||busy} onClick={onReadAll}><CheckCheck size={16}/> Hamısını oxunmuş et</button>
    </div>
    {!rows.length?<p className="empty">Hələ bildiriş yoxdur.</p>:rows.map(x=><article key={x.id} className="alertrow notification-row" role={onOpen?'button':undefined} tabIndex={onOpen?0:undefined} onClick={()=>onOpen?.(x)} onKeyDown={e=>{if(onOpen&&(e.key==='Enter'||e.key===' ')){e.preventDefault();onOpen(x)}}} style={{alignItems:'flex-start',gap:12,opacity:x.read_at ? 0.72 : 1,cursor:onOpen?'pointer':'default'}}>
      <Bell size={17}/>
      <div style={{flex:1,minWidth:0}}><b>{x.title}</b><p style={{margin:'5px 0'}}>{x.message}</p><small className="muted">{when(x.created_at)} · {x.severity==='critical'?'Təcili':x.severity==='warning'?'Diqqət':x.severity==='success'?'Uğurlu':'Məlumat'}</small></div>
      <span className="notification-open-label">Aç <ArrowUpRight size={14}/></span>
      {!x.read_at&&<button className="tiny" title="Oxunmuş et" aria-label="Oxunmuş et" onClick={e=>{e.stopPropagation();onRead(x.id)}}><CheckCheck size={16}/></button>}
    </article>)}
  </section>;
}

export function ActivityPanel({rows}){
  return <section className="panel">
    <div className="toolbar" style={{marginBottom:16}}><div><h2>Fəaliyyət tarixçəsi</h2><p>Məhsul, sifariş və xərclər üzrə son dəyişikliklər.</p></div><span className="muted">{rows.length} qeyd</span></div>
    {!rows.length?<p className="empty">Hələ fəaliyyət qeydə alınmayıb.</p>:<div className="tablewrap"><table><thead><tr><th>Tarix</th><th>Bölmə</th><th>Əməliyyat</th><th>Dəyişən sahələr</th><th>İstifadəçi</th></tr></thead><tbody>{rows.map(x=><tr key={x.id}><td>{when(x.created_at)}</td><td>{x.entity_type}</td><td>{x.action==='created'?'Yaradıldı':x.action==='updated'?'Yeniləndi':'Silindi'}</td><td>{(x.changed_fields||[]).join(', ')||'—'}</td><td>{x.actor_id?String(x.actor_id).slice(0,8)+'…':'Sistem'}</td></tr>)}</tbody></table></div>}
  </section>;
}
