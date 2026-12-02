import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {initialize,role} from './bootstrap.mjs';
const db=await initialize('supabase/schema.sql');
try {
  await db.exec(await fs.readFile('supabase/migrations/20261201_home_pin.sql','utf8'));
  const owner='10000000-0000-4000-8000-000000000001', admin='10000000-0000-4000-8000-000000000002', member='10000000-0000-4000-8000-000000000003';
  const a='20000000-0000-4000-8000-000000000001', b='20000000-0000-4000-8000-000000000002', draft='20000000-0000-4000-8000-000000000003';
  for(const [id,name] of [[owner,'Srecko-Admin'],[admin,'Other admin'],[member,'Srecko-Admin']]) {
    await db.query('insert into auth.users(id) values($1)',[id]);
    await db.query('insert into public.profiles(id,name) values($1,$2)',[id,name]);
  }
  for(const id of [owner,admin]) await db.query('insert into public.admins(user_id) values($1)',[id]);
  for(const [id,kind,status] of [[a,'project','published'],[b,'service','published'],[draft,'service','draft']]) await db.query("insert into public.listings(id,owner_id,kind,status,title,body,category) values($1,$2,$3,$4,'Test listing','A valid test listing','development')",[id,member,kind,status]);
  const state=async()=> (await db.query('select public.home_pin_state() as state')).rows[0].state;
  const pin=id=>db.query('select public.set_home_pin($1)',[id]);
  await role(db,owner); assert.deepEqual(await state(),{listing_id:null,can_manage:false}); await assert.rejects(pin(a),/FORBIDDEN/);
  await role(db,null,'postgres'); await db.query('update public.home_pin_settings set manager_id=$1 where id=1',[owner]);
  await role(db,owner); assert.equal((await state()).can_manage,true); await pin(a);
  await role(db,null); assert.deepEqual(await state(),{listing_id:a,can_manage:false}); await assert.rejects(pin(b),/permission denied/);
  for(const id of [admin,member]) {await role(db,id); assert.equal((await state()).can_manage,false); await assert.rejects(pin(b),/FORBIDDEN/); await assert.rejects(pin(null),/FORBIDDEN/); await assert.rejects(db.query('update public.home_pin_settings set manager_id=$1',[id]),/permission denied/);}
  await role(db,owner); await assert.rejects(pin(draft),/PIN_NOT_PUBLISHED/); assert.equal((await state()).listing_id,a); await pin(b); assert.equal((await state()).listing_id,b); await pin(null); assert.equal((await state()).listing_id,null); await pin(a);
  await role(db,member); await db.query("update public.listings set status='closed' where id=$1",[a]); assert.equal((await state()).listing_id,null); await db.query("update public.listings set status='published' where id=$1",[a]); assert.equal((await state()).listing_id,null);
  await role(db,owner); await pin(b); await role(db,null,'postgres'); await db.query('delete from public.listings where id=$1',[b]); assert.equal((await state()).listing_id,null);
  await role(db,null,'postgres'); await db.exec(await fs.readFile('supabase/migrations/20261201_home_pin.sql','utf8')); await role(db,owner); assert.equal((await state()).can_manage,true);
  console.log('PASS: default-deny, UUID-only access, spoofed profile, other admin, guest, direct write denial, pin replacement, draft rejection, unpin, close/delete cleanup, migration rerun.');
} finally {await db.close();}

