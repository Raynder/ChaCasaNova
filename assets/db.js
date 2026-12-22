// Supabase (chave publishable: pública por design; as tabelas só abrem via funções RPC)
const SB_URL='https://uddscldujudsnnywmrbo.supabase.co';
const SB_KEY='sb_publishable_1t4Mm55RwVqKJPraJGAA0w_mcnv8rRa';
async function rpc(fn,args){
  const r=await fetch(SB_URL+'/rest/v1/rpc/'+fn,{method:'POST',headers:{apikey:SB_KEY,'Content-Type':'application/json'},body:JSON.stringify(args||{})});
  if(!r.ok) throw new Error(r.status);
  return r.json();
}
