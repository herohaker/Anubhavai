import test from 'node:test';
import assert from 'node:assert/strict';
import {makeHandler,validateOutput} from '../api/text.mjs';
const text='This is a clear sample sentence. It was written to exercise validation and the JSON response.';
const invoke=async(handler,body,method='POST',headers={'content-type':'application/json'})=>{
 const res={h:{},setHeader(k,v){this.h[k]=v},end(v){this.data=JSON.parse(v)}};
 await handler({method,headers,body,socket:{remoteAddress:'test'}},res);return res;
};
const ok=(json)=>new Response(JSON.stringify({candidates:[{content:{parts:[{text:JSON.stringify(json)}]}}]}));
test('authorship signals stay bounded and never invent quotes',()=>{
 assert.deepEqual(validateOutput('detect',{score:102,summary:'Signals only.',signals:[{sentence:'made up',level:'high',reason:'x'}]},text),{score:100,summary:'Signals only.',signals:[]});
});
test('server-only key and valid rewrite output',async()=>{
 const h=makeHandler({getenv:k=>k==='GEMINI_API_KEY'?'mock-key':undefined,fetcher:async(url,options)=>{
  assert.equal(options.headers['x-goog-api-key'],'mock-key');assert.match(url,/gemini-3\.5-flash-lite/);
  assert.equal(JSON.parse(options.body).contents[0].parts[0].text,text);
  return ok({text:'Clear writing.'});
 }});
 const r=await invoke(h,{mode:'humanize',text});assert.equal(r.statusCode,200);assert.deepEqual(r.data,{text:'Clear writing.'});
});
test('detector returns matched evidence',async()=>{
 const h=makeHandler({getenv:k=>k==='GEMINI_API_KEY'?'mock-key':undefined,fetcher:async()=>ok({score:42,summary:'Uncertain.',signals:[{sentence:'This is a clear sample sentence.',level:'low',reason:'Plain wording.'}]})});
 const r=await invoke(h,{mode:'detect',text});assert.equal(r.statusCode,200);assert.equal(r.data.signals.length,1);
});
test('rejects missing key, short input, method, cross-site and non-JSON',async()=>{
 const h=makeHandler({getenv:()=>undefined}); const valid={mode:'humanize',text};
 assert.equal((await invoke(h,valid)).statusCode,503);
 assert.equal((await invoke(h,{...valid,text:'short'})).statusCode,400);
 assert.equal((await invoke(h,valid,'GET')).statusCode,405);
 assert.equal((await invoke(h,valid,'POST',{'content-type':'application/json','sec-fetch-site':'cross-site'})).statusCode,403);
 assert.equal((await invoke(h,valid,'POST',{})).statusCode,415);
});
test('upstream quota error does not leak the upstream payload',async()=>{
 const h=makeHandler({getenv:k=>k==='GEMINI_API_KEY'?'mock-key':undefined,fetcher:async()=>new Response('sensitive upstream error',{status:429})});
 const r=await invoke(h,{mode:'humanize',text});assert.equal(r.statusCode,429);assert.doesNotMatch(r.data.error,/sensitive/);
});
