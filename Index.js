const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } = require('@whiskeysockets/baileys');
const express = require('express');
const pino = require('pino');
const app = express();
app.get('/', (req,res)=>res.send('VORTEX-MD ONLINE'));
app.listen(process.env.PORT || 3000);
const PHONE = '27629868008';
async function start(){
  const { state, saveCreds } = await useMultiFileAuthState('auth');
  const { version } = await fetchLatestBaileysVersion();
  const sock = makeWASocket({ version, logger: pino({level:'silent'}), printQRInTerminal:false, auth: state, browser:['VORTEX-MD','Chrome','1.0'] });
  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('connection.update', async (u)=>{
    const { connection, lastDisconnect } = u;
    if(connection==='open') console.log('✅ CONNECTED AS VORTEX-MD');
    if(connection==='close'){
      const code = lastDisconnect?.error?.output?.statusCode;
      if(code !== DisconnectReason.loggedOut) start();
    }
  });
  if(!sock.authState.creds.registered){
    setTimeout(async()=>{
      try{
        const code = await sock.requestPairingCode(PHONE);
        console.log('========================');
        console.log('NUMBER:', PHONE);
        console.log('CODE:', code);
        console.log('EXPIRES IN 2 MINUTES - ENTER FAST IN WHATSAPP');
        console.log('========================');
      }catch(e){ console.log('Pairing failed, restart:', e.message); }
    }, 3000);
  }
  sock.ev.on('messages.upsert', async ({messages})=>{
    const m = messages[0];
    if(!m.message || m.key.fromMe) return;
    const jid = m.key.remoteJid;
    const text = m.message.conversation || m.message.extendedTextMessage?.text || '';
    if(text.toLowerCase()==='.ping') await sock.sendMessage(jid,{text:'🏓 Pong! VORTEX-MD Online'});
    if(text.toLowerCase()==='.menu') await sock.sendMessage(jid,{text:'*VORTEX-MD MENU*\n\n.ping - Check bot\n.menu - This menu\n.owner - Owner info'});
    if(text.toLowerCase()==='.owner') await sock.sendMessage(jid,{text:'Owner: +27629868008'});
  });
}
start();
