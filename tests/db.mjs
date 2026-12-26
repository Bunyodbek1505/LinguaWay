import { PGlite } from '@electric-sql/pglite'
import { readFile, readdir } from 'node:fs/promises'
const db=new PGlite()
try{
  await db.exec('create role anon; create role authenticated; create role service_role bypassrls;')
  for(const migration of (await readdir('supabase/migrations')).filter(x=>x.endsWith('.sql')).sort()){
    await db.exec(await readFile('supabase/migrations/'+migration,'utf8'))
    console.log('PASS migration',migration)
  }
  await db.exec('set role service_role;')
  for(const test of ['tests/stage4.sql','tests/stage5.sql']){
    await db.exec(await readFile(test,'utf8'))
    console.log('PASS SQL assertions',test)
  }
}finally{await db.close()}
