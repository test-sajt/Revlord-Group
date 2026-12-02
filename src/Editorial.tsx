import React, {useEffect, useState} from 'react';
import * as db from './db';
import type {Listing, Profile, ReviewStat, Partner} from './types';
import {field, Form, Link, Task, useData, useSite, Wait} from './ui';
import {Admin} from './Messages';
import {Icon} from './icons';

export interface Rights {owner:boolean; pins:boolean; partners:boolean}
type Featured = {l:Listing; p?:Profile; stat?:ReviewStat};
export function useHomePin() {
  const {user} = useSite();
  return useData(() => db.rpc<Featured[]>('featured_cards',{}),'featured-'+(user?.id || 'guest'));
}
export function PinControl({id,state,onSaved}:{id:string;state:Featured[];onSaved?:(pinned:boolean)=>void}) {
  const {rights,t,refresh}=useSite();
  const [choosing,choose]=useState(false);
  if (!rights.pins) return null;
  const ids=state.map(row=>row.l.id);
  const present=ids.includes(id);
  async function save(next:string[]) {
    await db.rpc('save_featured',{previous_ids:ids,next_ids:next});
    choose(false);onSaved?.(next.includes(id));refresh();
  }
  return <div className="ed-controls"><Task run={async()=>{
    if (!present && ids.length===3) {choose(true);return;}
    await save(present?ids.filter(x=>x!==id):[...ids,id]);
  }}>{present?t('Otkači','Unpin'):t('Zakači na početnu','Pin to home')}</Task>
  {choosing && <fieldset><legend>{t('Koji oglas želiš da zameniš?','Which listing should be replaced?')}</legend>
    {state.map(row=><Task key={row.l.id} run={()=>save(ids.map(x=>x===row.l.id?id:x))}>{row.l.title}</Task>)}
    <button onClick={()=>choose(false)}>{t('Odustani','Cancel')}</button></fieldset>}</div>;
}

function useDelayed(value:string) {
  const [result,set]=useState(value);
  useEffect(()=>{const timer=setTimeout(()=>set(value),220);return ()=>clearTimeout(timer);},[value]);
  return result;
}
type Candidate=Pick<Listing,'id'|'title'|'kind'|'category'>&{author:string};
function Pins() {
  const {t,refresh}=useSite();
  const pins=useHomePin();
  const [notice,setNotice]=useState('');
  const [text,setText]=useState(''), [kind,setKind]=useState('');
  const term=useDelayed(text);
  const found=useData(()=>db.rpc<Candidate[]>('find_pin_candidates',{term,kind_filter:kind}),'pin-search-'+kind+term);
  if (!pins.data) return <Wait error={pins.error}/>;
  const items=pins.data;
  async function move(index:number,delta:number) {
    const ids=items.map(x=>x.l.id), next=[...ids];
    [next[index],next[index+delta]]=[next[index+delta],next[index]];
    await db.rpc('save_featured',{previous_ids:ids,next_ids:next});refresh();
  }
  return <section><h2>{t('Istaknuti oglasi','Featured listings')} · {items.length}/3</h2>
    {notice && <p className="pin-receipt" role="status">{notice} · <Link to="/">{t('Pogledaj početnu','View home')}</Link></p>}
    {items.map((row,i)=><article className="ed-row" key={row.l.id}><strong>{i+1}. {row.l.title}</strong><div className="ed-controls">
    <Task disabled={!i} run={()=>move(i,-1)}>{t('Gore','Up')}</Task>
    <Task disabled={i===items.length-1} run={()=>move(i,1)}>{t('Dole','Down')}</Task>
    <PinControl id={row.l.id} state={items} onSaved={()=>setNotice(t('Otkačen oglas: ','Unpinned: ')+row.l.title)}/></div></article>)}
    <label>{t('Pronađi oglas po naslovu ili autoru','Find by title or author')}<input type="search" value={text} onChange={e=>setText(e.target.value)}/></label>
    <select aria-label={t('Vrsta oglasa','Listing type')} value={kind} onChange={e=>setKind(e.target.value)}>
    <option value="">{t('Sve vrste','All types')}</option><option value="project">{t('Poslovi','Jobs')}</option><option value="service">{t('Usluge','Services')}</option></select>
    {!found.data?<Wait error={found.error}/>:found.data.filter(x=>!items.some(y=>y.l.id===x.id)).map(x=><article className="ed-row" key={x.id}><div><Link to={'/listing/'+x.id}>{x.title}</Link><small>{x.author} · {x.category}</small></div><PinControl id={x.id} state={items} onSaved={()=>setNotice(t('Na početnoj: ','Featured on home: ')+x.title)}/></article>)}
    {found.data && !found.data.some(x=>!items.some(y=>y.l.id===x.id)) && <p>{t('Nema drugih oglasa za ovaj izbor.','No other matching listings.')}</p>}
  </section>;
}

function PartnerForm({item,done}:{item?:Partner;done:()=>void}) {
  const {user,t,refresh}=useSite();
  const [file,setFile]=useState<File>(),[preview,setPreview]=useState('');
  useEffect(()=>{if(!file){setPreview('');return;}const url=URL.createObjectURL(file);setPreview(url);return ()=>URL.revokeObjectURL(url);},[file]);
  return <Form label={t('Sačuvaj partnera','Save partner')} save={async f=>{
    const name=field(f,'name'),website=field(f,'website');
    if(website && !/^https?:\/\//i.test(website)) throw Error(t('Unesi http ili https adresu.','Enter an http or https address.'));
    let logo=item?.logo || '';
    if(file) logo=await db.upload('partner-logos',user!.id+'/'+crypto.randomUUID()+'.webp',file);
    const row={name,website,logo,visible:f.has('visible'),position:Number(field(f,'position'))};
    if(item) await db.update('brand_partners',item.id,row); else await db.insert('brand_partners',row);
    done();refresh();
  }}>
  <label>{t('Ime brenda','Brand name')}<input name="name" defaultValue={item?.name} required maxLength={80}/></label>
  <label>Logo · JPG / PNG / WebP<input type="file" accept="image/png,image/jpeg,image/webp" required={!item} onChange={e=>setFile(e.target.files?.[0])}/></label>
  {(preview || item?.logo) && <img className="ed-logo" src={preview || db.partnerLogo(item!.logo)} alt={t('Pregled logotipa','Logo preview')}/>}
  <label>{t('Sajt (opciono)','Website (optional)')}<input type="url" name="website" defaultValue={item?.website}/></label>
  <label>{t('Redosled (manji broj ide prvi)','Order (lowest first)')}<input name="position" type="number" min="0" max="9999" defaultValue={item?.position??10} required/></label>
  <label><input name="visible" type="checkbox" defaultChecked={item?.visible??true}/> {t('Objavljen','Published')}</label>
  <button type="button" onClick={done}>{t('Odustani','Cancel')}</button></Form>;
}
// Slika uvek ostaje unutar okvira, bez isecanja ili razvlačenja.
function PartnerLogo({item}:{item:Partner}) {
  const [failed,setFailed]=useState(false);
  const src=db.partnerLogo(item.logo);
  return <div className="pt-plate">{src && !failed
    ? <img loading="lazy" decoding="async" className="ed-logo" src={src} alt={item.name} onError={()=>setFailed(true)}/>
    : <span className="ed-monogram" aria-hidden="true">{item.name.slice(0,2).toUpperCase()}</span>}
  </div>;
}
export function Partners({preview=false}:{preview?:boolean}) {
  const {t,rights,refresh}=useSite();
  const canEdit=rights.partners && !preview;
  const q=useData(()=>db.rows('brand_partners',canEdit?{}:{visible:true},'*','position'),'brands-'+canEdit);
  const [editing,edit]=useState<string|null>(null);
  const title=t('Naši partneri','Our partners');
  if(preview && !q.data?.length) return null;
  const rows=preview?q.data?.slice(0,10):q.data;
  const visibleCount=q.data?.filter(x=>x.visible).length ?? 0;
  return <section className={'wrap ed-partners pt-section '+(preview?'pt-preview':'page pt-page')+(canEdit?' pt-manage':'')} aria-labelledby="pt-title">
    <div className="pt-head">
      <div className="pt-head-copy">
        <p className="rg-section-eyebrow">REVLORD GROUP / {t('PARTNERI','PARTNERS')}</p>
        {preview?<h2 id="pt-title">{title}</h2>:<h1 id="pt-title">{title}</h1>}
        <p className="pt-lead">{t('Brendovi i timovi koji grade zajedno sa RevLord Group zajednicom.','Brands and teams building together with the RevLord Group community.')}</p>
      </div>
      <div className="pt-head-side">
        {!preview && q.data && <span className="pt-count"><b>{visibleCount}</b>{t('aktivnih partnera','active partners')}</span>}
        {preview?<Link to="/partners" className="rg-section-all">{t('Svi partneri','All partners')} <Icon name="arrow-up-right" size={18}/></Link>:canEdit && <button className="primary" onClick={()=>edit('new')}>{t('Dodaj partnera','Add partner')}</button>}
      </div>
    </div>
    {canEdit && editing==='new' && <PartnerForm done={()=>edit(null)}/>}
    {!rows?<Wait error={q.error}/>:<div className="ed-brands pt-grid">{rows.map(item=><article className={'ed-brand pt-card'+(item.visible?'':' is-hidden')+(canEdit && editing===item.id?' is-editing':'')} key={item.id}>
      <PartnerLogo key={item.logo} item={item}/>
      <div className="pt-meta"><h3>{item.name}</h3><span className="pt-chip">{t('Partner','Partner')}</span></div>
      {!item.visible && <small className="pt-hidden">{t('Sakriven','Hidden')}</small>}
      {item.website && <a className="pt-visit" href={item.website} target="_blank" rel="noopener noreferrer" aria-label={t('Poseti sajt partnera ','Visit partner website ')+item.name}>{t('Poseti sajt','Visit website')} <Icon name="arrow-up-right" size={16}/></a>}
      {canEdit && <div className="ed-controls pt-controls"><button onClick={()=>edit(item.id)}>{t('Uredi','Edit')}</button><Task run={async()=>{await db.update('brand_partners',item.id,{visible:!item.visible});refresh();}}>{item.visible?t('Sakrij','Hide'):t('Objavi','Publish')}</Task></div>}
      {canEdit && editing===item.id && <PartnerForm item={item} done={()=>edit(null)}/>}
    </article>)}</div>}
    {rows?.length===0 && <div className="empty pt-empty"><Icon name="layers" size={28}/><p>{t('Trenutno nema objavljenih partnera.','No partners have been published yet.')}</p></div>}
  </section>;
}
type Member={id:string;name:string;pins:boolean;partners:boolean;moderator:boolean};
function Members() {
  const {t,refresh}=useSite();
  const [query,set]=useState(''),[selected,select]=useState<Member|null>(null);
  const term=useDelayed(query);
  const q=useData(()=>db.rpc<Member[]>('editorial_members',{term}),'staff-'+term);
  return <section><h2>{t('Administratori','Administrators')}</h2>
    <label>{t('Pronađi profil po imenu ili ID-u','Find profile by name or ID')}<input type="search" value={query} onChange={e=>{set(e.target.value);select(null);}}/></label>
    {selected && <Form key={selected.id} label={t('Sačuvaj ovlašćenja','Save permissions')} save={async f=>{
      await db.rpc('editorial_grant',{member:selected.id,allow_pins:f.has('pins'),allow_partners:f.has('partners'),moderator:f.has('moderator')});select(null);refresh();
    }}><strong>{selected.name}</strong><small>{selected.id}</small>
    <label><input type="checkbox" name="pins" defaultChecked={selected.pins}/> {t('Uređivanje početne','Edit featured listings')}</label>
    <label><input type="checkbox" name="partners" defaultChecked={selected.partners}/> {t('Uređivanje partnera','Edit partners')}</label>
    <label><input type="checkbox" name="moderator" defaultChecked={selected.moderator}/> {t('Moderacija sadržaja i razgovora','Moderate content and conversations')}</label></Form>}
    {!q.data?<Wait error={q.error}/>:q.data.map(m=><div className="ed-row" key={m.id}><div><b>{m.name}</b><small>{m.id}</small></div><button onClick={()=>select(m)}>{t('Ovlašćenja','Permissions')}</button></div>)}
    {q.data?.length===0 && <p>{t('Nema odgovarajućih profila.','No matching profiles.')}</p>}</section>;
}
export function EditorialPanel() {
  const {rights,admin,t}=useSite();
  const tabs=[
    ...(rights.pins?[{key:'pins',label:t('Istaknuti oglasi','Featured listings')}]:[]),
    ...(rights.partners?[{key:'partners',label:t('Partneri','Partners')}]:[]),
    ...(admin?[{key:'moderation',label:t('Moderacija','Moderation')}]:[]),
    ...(rights.owner?[{key:'members',label:t('Administratori','Administrators')}]:[])
  ];
  const [tab,set]=useState('');
  const active=tabs.some(x=>x.key===tab)?tab:tabs[0]?.key;
  return <section className="wrap page ed-panel"><h1>Admin panel</h1><div className="panel-layout"><div className="ed-tabs panel-menu">{tabs.map(x=><button key={x.key} aria-pressed={active===x.key} onClick={()=>set(x.key)}>{x.label}</button>)}</div>
  <div className="panel-page">{active==='pins'&&<Pins/>}{active==='partners'&&<Partners/>}{active==='moderation'&&<Admin/>}{active==='members'&&<Members/>}</div></div></section>;
}

