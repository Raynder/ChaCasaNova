if(location.search.includes("static"))document.documentElement.classList.add("static");
// ===== Configuração =====
const PIX_KEY = '96260033-7794-4594-b6ee-f11e6b9ec198';
const getGuest=()=>{try{return JSON.parse(localStorage.getItem('ccn_guest')||'null')}catch{return null}};
const primeiroNome=n=>(n||'').trim().split(/\s+/)[0];

// ===== Utilidades =====
function toast(msg){
  let t=document.querySelector('.toast');
  if(!t){t=document.createElement('div');t.className='toast';t.setAttribute('role','status');document.body.appendChild(t);}
  t.textContent=msg;t.classList.add('show');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('show'),2800);
}
function confetti(){
  const cores=['#f2c230','#f4ead2','#c4262e','#6f7d4e','#e8742a'];
  for(let i=0;i<70;i++){
    const c=document.createElement('i');c.className='confetti';
    c.style.cssText=`left:${Math.random()*100}vw;background:${cores[i%cores.length]};animation-duration:${2+Math.random()*2}s;animation-delay:${Math.random()*.4}s`;
    document.body.appendChild(c);setTimeout(()=>c.remove(),4500);
  }
}

// ===== Aparecer ao rolar =====
const io=new IntersectionObserver(es=>es.forEach(e=>{
  if(!e.isIntersecting) return;
  const d=e.target.dataset.delay||0;
  setTimeout(()=>e.target.classList.add('show'),d);io.unobserve(e.target);
}),{threshold:.12});
document.querySelectorAll('.reveal').forEach(el=>io.observe(el));

// ===== Lista de presentes =====
const grid=document.getElementById('grid');
const modal=document.getElementById('modal');
if(grid&&modal){
  // acesso só para quem confirmou presença ("vou") com nome
  const guest=getGuest();
  if(!guest||!guest.nome||guest.vai!=='sim'){location.replace('presenca.html?lista');}
  const taken=JSON.parse(localStorage.getItem('ccn_taken')||'{}');
  const visited=JSON.parse(localStorage.getItem('ccn_visited')||'{}');
  const GIFT='<svg aria-hidden="true"><use href="#i-gift"/></svg>';
  const pixModal=document.getElementById('pixModal'),thanksModal=document.getElementById('thanksModal');
  let atual=null;
  document.getElementById('pixKey').textContent=PIX_KEY;
  const abrir=m=>m.classList.add('open');
  const fechar=m=>m.classList.remove('open');
  const fecharTodos=()=>[modal,pixModal,thanksModal].forEach(fechar);
  const rotulo=(c)=>c.classList.contains('taken')?'Comprado ✓':(visited[c.dataset.id]?'Já comprei':'Ver presente');
  const setRotulo=c=>{c.querySelector('.btn').lastChild.textContent=rotulo(c);};

  function criarCard(it,i){
    const temLink=/^https?:\/\//i.test(it.link||'');
    const c=document.createElement('a');
    c.className='card';c.dataset.delay=(i%4)*90;c.dataset.id=it.id;c.dataset.link=temLink?it.link:'';
    c.href=temLink?it.link:'#';
    const tile=document.createElement('div');tile.className='tile';
    if(it.foto){const im=document.createElement('img');im.src=it.foto;im.alt=it.nome;im.loading='lazy';tile.appendChild(im);}
    else tile.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="#3b2412" stroke-width="1.4" stroke-linejoin="round" style="opacity:.5"><use href="#i-gift"/></svg>';
    const nm=document.createElement('div');nm.className='nm';nm.textContent=it.nome;
    const btn=document.createElement('span');btn.className='btn';btn.innerHTML=GIFT+'Ver presente';
    const pr=document.createElement('div');pr.className='pr';pr.textContent=it.preco||'';
    c.append(tile,nm);if(it.preco)c.append(pr);c.append(btn);
    if(taken[it.id]) c.classList.add('taken');
    setRotulo(c);
    io.observe(c);
    return c;
  }

  const takenReady=rpc('gifts_taken').then(ids=>ids.forEach(id=>{taken[id]=taken[id]||1;})).catch(()=>{});
  takenReady.then(()=>fetch('data/presentes.json?'+Date.now())).then(r=>r.json()).then(lista=>{
    grid.replaceChildren(...lista.map(criarCard));
    if(!lista.length) grid.innerHTML='<p class="vazio">A lista será publicada em breve ♡</p>';
    setTimeout(revelarVisiveis,100);
  }).catch(()=>{grid.innerHTML='<p class="vazio">Não foi possível carregar a lista. Tente novamente.</p>';});

  // clique no presente: nunca vai direto ao link, antes mostra a instrução
  grid.addEventListener('click',e=>{
    const c=e.target.closest('.card'); if(!c) return;
    e.preventDefault();
    if(c.classList.contains('taken')){toast('Esse presente já foi comprado ♡');return;}
    atual=c;
    document.getElementById('mItem').textContent=c.querySelector('.nm').textContent;
    document.getElementById('goProduct').style.display=c.dataset.link?'':'none';
    abrir(modal);
  });
  document.getElementById('goProduct').onclick=()=>{
    if(!atual) return;
    visited[atual.dataset.id]=1;localStorage.setItem('ccn_visited',JSON.stringify(visited));
    setRotulo(atual);
    window.open(atual.dataset.link,'_blank','noopener');
    fechar(modal);
    toast('Depois de comprar, volte aqui e toque em “Já comprei” ♡');
  };
  document.getElementById('markBought').onclick=()=>{
    if(!atual) return;
    const card=atual,nomeItem=card.querySelector('.nm').textContent;
    rpc('mark_gift',{p_gift:card.dataset.id,p_nome:getGuest().nome}).then(ok=>{
      card.classList.add('taken');setRotulo(card);
      if(ok===false) toast('Opa, alguém acabou de marcar esse presente ♡');
    }).catch(()=>toast('Sem conexão: não consegui registrar. Tente de novo.'));
    fechar(modal);agradecer('Você escolheu “'+atual.querySelector('.nm').textContent+'”. Ficou marcado como Comprado, e isso vai ajudar muito a montar nossa casa nova.');
  };

  // Pix
  document.getElementById('openPix').onclick=()=>abrir(pixModal);
  document.getElementById('copyPix').onclick=async()=>{
    try{await navigator.clipboard.writeText(PIX_KEY);toast('Chave Pix copiada!');}catch{toast('Chave: '+PIX_KEY);}
  };
  document.getElementById('confirmPix').onclick=()=>{
    rpc('mark_gift',{p_gift:'pix-'+Date.now()+'-'+Math.random().toString(36).slice(2,6),p_nome:getGuest().nome}).catch(()=>{});
    fechar(pixModal);agradecer('Seu Pix é um presente que vai direto para a nossa casa nova. Recebemos com muito carinho!');
  };

  function agradecer(msg){
    document.getElementById('tTitle').textContent='Muito obrigado, '+primeiroNome(getGuest().nome)+'!';
    document.getElementById('tMsg').textContent=msg;
    abrir(thanksModal);confetti();
  }
  document.getElementById('thanksOk').onclick=()=>fechar(thanksModal);
  document.querySelectorAll('.modal').forEach(m=>m.addEventListener('click',e=>{ if(e.target===m||e.target.closest('.close')) fechar(m); }));
  document.addEventListener('keydown',e=>{ if(e.key==='Escape') fecharTodos(); });
}

// ===== Confirmação de presença =====
const form=document.getElementById('rsvp');
if(form){
  if(location.search.includes('lista')) setTimeout(()=>toast('Confirme sua presença para liberar a lista de presentes 😉'),600);
  form.addEventListener('submit',e=>{
    e.preventDefault();
    const campo=form.querySelector('[name=nome]'),fld=campo.closest('.fld');
    fld.classList.remove('err');
    if(!campo.value.trim()){void fld.offsetWidth;fld.classList.add('err');campo.focus();toast('Escreve seu nome pra gente 😉');return;}
    const dados=Object.fromEntries(new FormData(form));
    const lista=JSON.parse(localStorage.getItem('ccn_rsvp')||'[]');lista.push({...dados,em:new Date().toISOString()});
    localStorage.setItem('ccn_rsvp',JSON.stringify(lista));
    const ok=document.getElementById('ok');
    const vai=dados.vai==='sim';
    ok.textContent=vai?`Oba, ${dados.nome.split(' ')[0]}! Te esperamos dia 09/01/2027, às 16h, no churrasco 🍖🍻 Agora a lista de presentes está liberada!`:`Que pena, ${dados.nome.split(' ')[0]}! Vamos sentir sua falta ♡`;
    ok.classList.remove('show');void ok.offsetWidth;ok.classList.add('show');
    if(vai) confetti();
    rpc('send_rsvp',{p_nome:dados.nome,p_vai:vai,p_pessoas:vai?parseInt(dados.pessoas)||1:0,p_recado:dados.recado||''}).catch(()=>toast('Sem conexão: tente confirmar de novo.'));
    const gl=document.getElementById('goList');
    if(vai){localStorage.setItem('ccn_guest',JSON.stringify({nome:dados.nome.trim(),vai:'sim'}));if(gl)gl.style.display='flex';}
    else{localStorage.removeItem('ccn_guest');if(gl)gl.style.display='none';}
    form.reset();
  });
  // esconde a quantidade quando a pessoa não vai
  form.querySelectorAll('[name=vai]').forEach(r=>r.addEventListener('change',()=>{
    document.getElementById('qtdFld').style.display=form.vai.value==='sim'?'':'none';
  }));
}

// Garantia: mostra o que já está na tela mesmo se o observer falhar
function revelarVisiveis(){document.querySelectorAll('.card:not(.show),.reveal:not(.show)').forEach(e=>{const r=e.getBoundingClientRect();if(r.top<innerHeight&&r.bottom>0)e.classList.add('show');});}
addEventListener('load',()=>setTimeout(revelarVisiveis,900));
addEventListener('scroll',()=>{clearTimeout(revelarVisiveis._t);revelarVisiveis._t=setTimeout(revelarVisiveis,250);},{passive:true});
addEventListener('resize',revelarVisiveis);
