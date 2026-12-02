import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {initialize,role} from './bootstrap.mjs';
const db=await initialize('supabase/schema.sql');
const uuid=i=>'10000000-0000-4000-8000-'+String(i).padStart(12,'0');
const owner=uuid(1),editor=uuid(2),member=uuid(3);
const ids=[11,12,13,14].map(uuid);
const scalar=async(sql,args=[])=>(await db.query(sql,args)).rows[0]?.v;
const migrate=async name=>db.exec(await fs.readFile('supabase/migrations/'+name,'utf8'));
const save=(old,next)=>db.query('select public.save_featured($1,$2)',[old,next]);
const cards=()=>scalar('select public.featured_cards() as v');
try {
  for(const f of (await fs.readdir('supabase/migrations')).sort()) {
    if(f.startsWith('20261202'))break;
    await migrate(f);
  }
  for(const id of [owner,editor,member]){
    await db.query('insert into auth.users(id) values($1)',[id]);
    await db.query("insert into public.profiles(id,name) values($1,'Member')",[id]);
  }
  for(const id of ids)await db.query("insert into public.listings(id,owner_id,kind,status,title,body,category) values($1,$2,'project','published','Example','Example body','development')",[id,member]);
  await db.query('update public.home_pin_settings set manager_id=$1,listing_id=$2 where id=1',[editor,ids[0]]);
  await migrate('20261202_editorial.sql');
  await db.query('insert into public.editorial_owner(user_id) values($1)',[owner]);
  await role(db,editor);
  assert.equal((await cards())[0].l.id,ids[0]);
  await save(ids.slice(0,1),ids.slice(0,3));
  await assert.rejects(save(ids.slice(0,1),ids.slice(0,2)),/PINS_CHANGED/);
  await assert.rejects(save(ids.slice(0,3),ids),/INVALID_PINS/);
  const next=[ids[3],ids[1],ids[2]];
  await save(ids.slice(0,3),next);
  assert.deepEqual((await cards()).map(x=>x.l.id),next);
  await assert.rejects(db.query("insert into public.brand_partners(name) values('Brand')"),/policy|permission/);
  await role(db,owner);
  await db.query('select public.editorial_grant($1,false,true,false)',[editor]);
  await role(db,editor);
  await assert.rejects(save(next,[]),/FORBIDDEN/);
  await assert.rejects(db.query('select public.editorial_grant($1,true,true,true)',[editor]),/FORBIDDEN/);
  await db.query("insert into public.brand_partners(name,visible) values('Hidden brand',false)");
  await db.query("insert into storage.objects(name,bucket_id) values($1,'partner-logos')",[editor+'/'+uuid(90)+'.webp']);
  assert.equal(await scalar('select count(*)::int as v from public.admins where user_id=$1',[editor]),0);
  await role(db,member);
  await assert.rejects(db.query("insert into storage.objects(name,bucket_id) values($1,'partner-logos')",[member+'/'+uuid(91)+'.webp']),/policy/);
  await db.query("update public.listings set status='closed' where id=$1",[ids[3]]);
  await db.query('delete from public.listings where id=$1',[ids[1]]);
  await role(db,null);
  assert.deepEqual((await cards()).map(x=>x.l.id),[ids[2]]);
  assert.equal(await scalar('select count(*)::int as v from public.brand_partners'),1);
  await role(db,null,'postgres');await migrate('20261202_editorial.sql');
  assert.deepEqual((await cards()).map(x=>x.l.id),[ids[2]]);
  console.log('PASS: pin transfer, ordering, stale edits, limit, replacement, closure, deletion, owner grants, role isolation, logo policies, visibility and repeat migration.');
} finally {await db.close();}

