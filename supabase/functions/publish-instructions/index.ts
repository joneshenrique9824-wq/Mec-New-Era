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
const steps=[["📘 01 — COMO FAZER UM ORÇAMENTO","① Abra Orçamento.\n② Escolha Serviços avulsos ou Full Tuning.\n③ Busque o serviço.\n④ Filtre por categoria.\n⑤ Adicione os serviços.\n⑥ Informe quantidades de kits e pneus.\n⑦ Confira total, mecânica (15%) e funcionário (85%).\n⑧ Copie o orçamento.\n⑨ Imprima se necessário.\n⑩ Limpe para iniciar outro orçamento.\n⑪ Finalize somente após realizar o serviço e receber o pagamento.","tutorial_01_orcamento.png"],["🚨 02 — FINALIZAÇÃO OBRIGATÓRIA","① Após concluir o serviço e receber o pagamento, clique em **Finalizar atendimento e registrar venda**.\n② Confira o protocolo e clique em **Enviar registro ao Discord** para formalizar o atendimento.\nDepois consulte a Carteira e realize o repasse de 15% no painel em game. Registre o depósito e envie o comprovante.\n**Não duplique atendimentos.**","tutorial_finalizar_orcamento.png"],["🛒 03 — REGISTRAR VENDAS","① Abra Registrar venda.\n② Selecione o produto.\n③ Informe a quantidade.\n④ Confira o valor unitário.\n⑤ Confira o total e os 15% da mecânica.\n⑥ Registre a venda paga, somente se ainda não registrada pelo orçamento.\n**Exemplo:** 4 kits × R$ 20.000 = R$ 80.000. Deposite R$ 12.000 no painel em game; funcionário fica com R$ 68.000.","tutorial_02_registrar_vendas.png"],["🏦 04 — CARTEIRA E DEPÓSITOS","① Abra Carteira.\n② Comissão a repassar: 15% da mecânica.\n③ Em conferência: aguarda aprovação.\n④ Total já repassado: valores aprovados.\n⑤ Disponível para depósito: consulte o saldo.\n**Deposite primeiro no painel em game e tire print.**\n⑥ Informe o valor efetivamente depositado.\n⑦ Confira Valor reconhecido.\n⑧ Use saldo integral se corresponder ao depósito.\n⑨ Registre depósito.\n⑩ Envie comprovante e aguarde aprovação.\nDigite 348150 ou 348.150, sem acrescentar ,00. O site não transfere dinheiro no jogo.","tutorial_03_carteira.png"]];
let sent=0;
try {
const images=await Promise.all(steps.map(async ([,,filename])=>{const response=await fetch('https://undergrounddev.vercel.app/tutorials/'+filename);if(!response.ok)throw new Error('Imagem indisponível: '+filename);const bytes=new Uint8Array(await response.arrayBuffer());if(bytes.length<8||bytes[0]!==137||bytes[1]!==80||bytes[2]!==78||bytes[3]!==71)throw new Error('PNG inválido: '+filename);return bytes;}));
for(const [index,[title,description,filename]] of steps.entries()){
const form=new FormData();form.append('files[0]',new Blob([images[index]],{type:'image/png'}),filename);
form.append('payload_json',JSON.stringify({allowed_mentions:{parse:[]},username:'Underground Performance',embeds:[{title,url:'https://undergrounddev.vercel.app/',description,image:{url:'attachment://'+filename},color:0xb5fa52,footer:{text:'NEW ERA CITY • Manual do funcionário'}}]}));
const response=await fetch(hook,{method:'POST',body:form});if(!response.ok)return reply(502,'Envio interrompido após '+sent+' mensagens. HTTP '+response.status);sent++;await new Promise(resolve=>setTimeout(resolve,1000));}
return reply(200,'Manual publicado: '+sent+' mensagens com imagens.');
}catch(e){return reply(502,'Falha após '+sent+' mensagens: '+(e instanceof Error?e.message:'erro desconhecido'));}
});