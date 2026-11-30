// Integration check against the running local dev server. No login or database writes.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {encodeReply}=require('next/dist/compiled/react-server-dom-webpack/client.node');
import {readFileSync} from 'node:fs';
const base='http://localhost:3000';
const path='/panel/urunler/anadolu/gorseller';
await fetch(base+path);
const manifest=JSON.parse(readFileSync('.next/dev/server/server-reference-manifest.json','utf8'));
const action=Object.entries(manifest.node).find(([,entry])=>entry.exportedName==='updateProductMedia');
assert.ok(action,'Photo action must be compiled by the dev server');
for(const megabytes of [12,20]){
 const form=new FormData();
 form.set('id','anadolu');form.set('expected','[]');form.set('confirm','on');
 const fileSize=megabytes/2*1024*1024;
 form.append('images',new Blob([new Uint8Array(fileSize)],{type:'image/jpeg'}),'first.jpg');
 form.append('images',new Blob([new Uint8Array(fileSize)],{type:'image/jpeg'}),'second.jpg');
 const response=await fetch(base+path,{method:'POST',headers:{'Next-Action':action[0],Origin:base},body:await encodeReply([{message:'',ok:false},form]),redirect:'manual'});
 const body=await response.text();
 assert.equal(response.status,200,`${megabytes} MB multipart upload should reach the action (received ${response.status})`);
 assert.ok(body.includes('Fotoğrafları yalnızca yetkili yöneticiler değiştirebilir.'),'Anonymous request must reach and be denied by the photo action, without attempting image processing or storage writes');
 console.log(`${megabytes} MB multipart upload reaches the photo action intact; anonymous writes remain denied.`);
}
