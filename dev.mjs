import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import api from './api/text.mjs';
const routes={'/':'index.html','/ai-detector':'index.html','/style.css':'style.css','/app.js':'app.js','/mark.svg':'mark.svg'};
const types={html:'text/html',css:'text/css',js:'text/javascript',svg:'image/svg+xml'};
createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(path==='/api/text'){
  try{let len=0, chunks=[];for await(const buf of req){len+=buf.length;if(len>65000){res.writeHead(413,{'Content-Type':'application/json'});res.end('{"error":"Request too large."}');return;}chunks.push(buf);}
  req.body=Buffer.concat(chunks).toString(); await api(req,res);}catch{if(!res.headersSent)res.writeHead(500);res.end();}return;
 }
 const file=routes[path]; if(!file){res.writeHead(404).end('Not found');return;}
 try{res.writeHead(200,{'Content-Type':types[file.split('.').pop()]+'; charset=utf-8'}).end(await readFile(new URL('./public/'+file,import.meta.url)));}catch{res.end();}
}).listen(Number(process.env.PORT)||4173,'0.0.0.0',()=>console.log('http://localhost:'+(process.env.PORT||4173)));
