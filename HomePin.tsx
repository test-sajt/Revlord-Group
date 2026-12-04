import React, {useState} from 'react';
import * as db from './db';
import {Icon} from './icons';
import {explain, useData, useSite} from './ui';

type PinState = {listing_id: string | null; can_manage: boolean};
export function useHomePin() {
  const {user} = useSite();
  return useData(() => db.rpc<PinState>('home_pin_state', {}), 'home-pin-' + (user?.id || 'guest'));
}
export function PinControl({id, state}: {id:string; state:PinState}) {
  const {t, refresh} = useSite();
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  if (!state.can_manage) return null;
  const pinned = state.listing_id === id;
  async function change() {
    if (!pinned && state.listing_id && !window.confirm(t('Zameni trenutno zakačeni oglas ovim oglasom?', 'Replace the current pinned listing with this one?'))) return;
    setBusy(true); setError('');
    try { await db.rpc('set_home_pin', {target_listing: pinned ? null : id}); refresh(); }
    catch(e) { setError(explain(e,t)); }
    finally { setBusy(false); }
  }
  return <div className="rg-pin-control"><button type="button" className="rg-pin-button" disabled={busy} onClick={change}><Icon name="pin" size={17}/>{busy?t('Čuvanje…','Saving…'):pinned?t('Otkači sa početne','Unpin from home'):t('Zakači na početnu','Pin to home')}</button>{error&&<p role="alert">{error}</p>}</div>;
}
export function Partners() {
  const {t}=useSite();
  return <section className="wrap rg-partners" id="partners" aria-labelledby="rg-partners-title">
    <div className="rg-partner-panel">
      <div className="rg-partner-copy"><p className="rg-section-eyebrow">REVLORD GROUP / {t('PARTNERSTVA','PARTNERSHIPS')}</p>
        <h2 id="rg-partners-title">{t('Naši partneri','Our partners')}</h2>
        <p>{t('Upoznaj partnere sa kojima sarađujemo. Zajedno gradimo prostor za digitalne talente i nove projekte.','Meet the partners we work with. Together, we build a space for digital talent and new projects.')}</p>
      </div>
      <article className="rg-partner-card"><div className="rg-partner-mark" aria-hidden="true">WP<span>_</span></div><div className="rg-partner-info"><span className="rg-partner-label">{t('PARTNER','PARTNER')} / 01</span><h3>WP_Studio</h3><p>{t('Partner Revlord Group','Revlord Group partner')}</p></div><span className="rg-partner-symbol" aria-hidden="true"><Icon name="sparkles" size={23}/></span></article>
    </div>
  </section>;
}
