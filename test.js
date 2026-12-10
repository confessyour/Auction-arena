const { io } = require('socket.io-client'); const U='http://localhost:3000';
const ask=(s,e,d)=>new Promise(r=>s.emit(e,d,r)); const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const a=io(U),b=io(U); let sa,sb; a.on('state',s=>sa=s); b.on('state',s=>sb=s); await wait(300);
 const c=await ask(a,'create',{name:'A',mode:'ipl',token:'ta',settings:{timer:3,maxSquad:3}});
 await wait(150); console.log('join',(await ask(b,'join',{code:c.code,name:'B',token:'tb'})).ok);
 await wait(150); await ask(a,'ready',{}); await wait(150); await ask(b,'ready',{}); await wait(150);
 console.log('start',await ask(a,'start',{})); await wait(200);
 const base=sa.current.player.base;
 console.log('A bid',await ask(a,'bid',{amount:base})); await wait(150);
 console.log('A self-outbid (expect error)',await ask(a,'bid',{amount:base+1})); await wait(150);
 console.log('B low bid (expect error)',await ask(b,'bid',{amount:base})); await wait(150);
 console.log('B overspend (expect error)',await ask(b,'bid',{amount:9999})); await wait(150);
 console.log('B bid',await ask(b,'bid',{amount:base+0.25}));
 await wait(5600); console.log('last:',sa.last.type,sa.last.to,sa.last.price,'| B budget',sb.players.find(p=>p.name==='B').budget);
 console.log('late bid (expect error)',await ask(a,'bid',{amount:50}));
 // run remaining lots to completion with no bids
 for(let i=0;i<40&&sa.state!=='done';i++) await wait(1000);
 console.log('final state',sa.state, sa.results&&Object.values(sa.results).map(r=>r.total)); process.exit(0);
})();
