import {createClient} from 'https://esm.sh/@supabase/supabase-js@2';
Deno.serve(async req=>{
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS'};
if(req.method==='OPTIONS')return new Response(null,{headers:cors});
const headers={...cors,'Content-Type':'application/json'};
const reply=(status:number,message:string)=>new Response(JSON.stringify({message}),{status,headers});
if(req.method!=='POST')return reply(405,'Método inválido');
const token=req.headers.get('Authorization');if(!token)return reply(401,'Autenticação necessária');
const db=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_ANON_KEY')!,{global:{headers:{Authorization:token}}});
const {data:{user},error}=await db.auth.getUser();if(error||!user)return reply(401,'Sessão inválida');
const {data:org}=await db.from('organizations').select('id').eq('slug','new-era-city').maybeSingle();
if(!org)return reply(403,'Organização indisponível');
const {data:member}=await db.from('organization_members').select('role').eq('organization_id',org.id).eq('user_id',user.id).eq('status','active').maybeSingle();
if(!member||member.role!=='proprietario')return reply(403,'Apenas proprietário');
const hook=Deno.env.get('DISCORD_WEBHOOK_INSTRUCTIONS');if(!hook)return reply(503,'Webhook não configurado');
const steps=[["01 • Orçamento","Selecione serviços avulsos ou Full Tuning, informe cliente e quantidades. Confira kits, pneus, observações e resumo. Copie o orçamento se necessário."],["02 • Finalização obrigatória","Após realizar o serviço e receber o pagamento, clique em **Finalizar atendimento e registrar venda**. Confira o protocolo e clique em **Enviar registro ao Discord**. Confirme o envio. Não duplique a venda."],["03 • Registrar vendas","Selecione produto, quantidade e valor unitário. Confira o total e os 15% da mecânica. Registre somente vendas pagas ainda não registradas. Exemplo: 4 kits de R$ 20.000 = R$ 80.000; repasse R$ 12.000; funcionário R$ 68.000."],["04 • Carteira e depósitos","Consulte o saldo disponível. Deposite primeiro no painel em game e tire print. Informe o valor efetivamente depositado no site, confira Valor reconhecido, registre depósito e envie comprovante. Aguarde aprovação. Digite 348150 ou 348.150, sem ,00. O site não transfere dinheiro no jogo."]];
const body=await req.json().catch(()=>null);
const images=body?.images;
if(!Array.isArray(images)||images.length!==4||images.some((x:unknown)=>typeof x!=='string'||!x.startsWith('data:image/png;base64,')||x.length>8000000))return reply(400,'Selecione as quatro imagens PNG na ordem indicada.');
let sent=0;
try{for(const [index,[title,description]] of steps.entries()){const form=new FormData();const filename='tutorial-'+(index+1)+'.png';const bytes=Uint8Array.from(atob(images[index].split(',')[1]),c=>c.charCodeAt(0));form.append('files[0]',new Blob([bytes],{type:'image/png'}),filename);form.append('payload_json',JSON.stringify({allowed_mentions:{parse:[]},username:'Underground Performance',embeds:[{title,url:'https://undergrounddev.vercel.app/',description,image:{url:'attachment://'+filename},color:0xb5fa52,footer:{text:'NEW ERA CITY • Manual do funcionário'}}]}));const response=await fetch(hook,{method:'POST',body:form});if(!response.ok)return reply(502,'Envio interrompido após '+sent+' mensagens. HTTP '+response.status);sent++;await new Promise(resolve=>setTimeout(resolve,1000));}return reply(200,'Manual publicado: '+sent+' mensagens separadas.')}catch{return reply(502,'Falha de comunicação após '+sent+' mensagens')}
});