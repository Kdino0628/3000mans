const http=require('http'),fs=require('fs'),{WebSocketServer}=require('ws');
const html=fs.readFileSync(__dirname+'/index.html');
const srv=http.createServer((q,r)=>{if(q.url=='/health'){r.end('ok');return}r.writeHead(200,{'content-type':'text/html; charset=utf-8'});r.end(html)});
const wss=new WebSocketServer({server:srv}),R={};
const send=(w,m)=>{if(w&&w.readyState==1)w.send(JSON.stringify(m))};
wss.on('connection',ws=>{
ws.on('message',d=>{let m;try{m=JSON.parse(d)}catch(e){return}if(!m||m.t=='p')return;
 if(m.t=='H'){const c=String(m.code||'').slice(0,8);let r=R[c];if(r&&r.host&&r.host.readyState==1&&!m.r)return send(ws,{t:'taken'});if(!r)r=R[c]={cl:{}};r.host=ws;ws.room=c;ws.role='h';send(ws,{t:'ok'})}
 else if(m.t=='C'){const r=R[m.code];if(!r||!r.host||r.host.readyState!=1)return send(ws,{t:'e',m:'방을 찾지 못했거나 방장이 연결돼 있지 않아요'});ws.room=m.code;ws.role='c';ws.pid=String(m.id).slice(0,40);r.cl[ws.pid]=ws;send(r.host,{t:'j',id:ws.pid,n:String(m.n).slice(0,10)})}
 else if(m.t=='a'){const r=R[ws.room];if(ws.role=='c'&&r)send(r.host,{t:'a',id:ws.pid,k:m.k,x:m.x})}
 else if(ws.role=='h'){const r=R[ws.room];if(!r||r.host!==ws)return;const to=m.to;delete m.to;if(to)send(r.cl[to],m);else for(const k in r.cl)send(r.cl[k],m)}});
ws.on('close',()=>{const r=R[ws.room];if(!r)return;if(ws.role=='c'&&r.cl[ws.pid]===ws)delete r.cl[ws.pid];if(ws.role=='h')setTimeout(()=>{if(R[ws.room]&&R[ws.room].host===ws)delete R[ws.room]},3600000)})});
setInterval(()=>wss.clients.forEach(w=>{if(w.alive===false)return w.terminate();w.alive=false;w.ping()}),30000);
wss.on('connection',w=>{w.alive=true;w.on('pong',()=>w.alive=true)});
srv.listen(process.env.PORT||3000,()=>console.log('listening'));
