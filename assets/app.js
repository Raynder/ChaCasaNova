if(location.search.includes("static"))document.documentElement.classList.add("static");
// ===== Configuração =====
const PIX_KEY = 'casanova@email.com'; // troque pela chave PIX real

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
  const taken=JSON.parse(localStorage.getItem('ccn_taken')||'{}');
  const GIFT='<svg aria-hidden="true"><use href="#i-gift"/></svg>';
  let atual=null;
  const nome=document.getElementById('mNome');
  document.getElementById('pixKey').textContent=PIX_KEY;
  const fechar=()=>modal.classList.remove('open');

  function criarCard(it,i){
    const temLink=/^https?:\/\//i.test(it.link||'');
    const c=document.createElement(temLink?'a':'div');
    c.className='card';c.dataset.delay=(i%4)*90;c.dataset.id=it.id;
    if(temLink){c.href=it.link;c.target='_blank';c.rel='noopener noreferrer';}
    const tile=document.createElement('div');tile.className='tile';
    if(it.foto){const im=document.createElement('img');im.src=it.foto;im.alt=it.nome;im.loading='lazy';tile.appendChild(im);}
    else tile.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="#3b2412" stroke-width="1.4" stroke-linejoin="round" style="opacity:.5"><use href="#i-gift"/></svg>';
    const nm=document.createElement('div');nm.className='nm';nm.textContent=it.nome;
    const btn=document.createElement(temLink?'span':'button');btn.className='btn';
    btn.innerHTML=GIFT+(temLink?'Ver presente':'Presentear');
    const pr=document.createElement('div');pr.className='pr';pr.textContent=it.preco||'';
    c.append(tile,nm);if(it.preco)c.append(pr);c.append(btn);
    if(!temLink&&taken[it.id]) marcar(c);
    io.observe(c);
    return c;
  }
  function marcar(card){card.classList.add('taken');card.querySelector('.btn').lastChild.textContent='Presenteado ✓';}

  fetch('data/presentes.json?'+Date.now()).then(r=>r.json()).then(lista=>{
    grid.replaceChildren(...lista.map(criarCard));
    if(!lista.length) grid.innerHTML='<p class="vazio">A lista será publicada em breve ♡</p>';
    setTimeout(revelarVisiveis,100);
  }).catch(()=>{grid.innerHTML='<p class="vazio">Não foi possível carregar a lista. Tente novamente.</p>';});

  // só itens sem link abrem o PIX; os com link redirecionam sozinhos
  grid.addEventListener('click',e=>{
    const b=e.target.closest('button.btn'); if(!b) return;
    atual=b.closest('.card');
    document.getElementById('mItem').textContent=atual.querySelector('.nm').textContent;
    modal.classList.add('open'); setTimeout(()=>nome.focus(),50);
  });
  modal.addEventListener('click',e=>{ if(e.target===modal||e.target.closest('.close')) fechar(); });
  document.addEventListener('keydown',e=>{ if(e.key==='Escape') fechar(); });

  document.getElementById('copyPix').onclick=async()=>{
    try{await navigator.clipboard.writeText(PIX_KEY);toast('Chave PIX copiada!');}catch{toast('Chave: '+PIX_KEY);}
  };
  document.getElementById('confirmGift').onclick=()=>{
    taken[atual.dataset.id]=nome.value.trim()||'Anônimo';
    localStorage.setItem('ccn_taken',JSON.stringify(taken));
    marcar(atual);fechar();nome.value='';confetti();toast('Muito obrigado pelo presente! 🎉');
  };
}

// ===== Confirmação de presença =====
const form=document.getElementById('rsvp');
if(form){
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
    ok.textContent=vai?`Oba, ${dados.nome.split(' ')[0]}! Te esperamos no churrasco 🍖🍻`:`Que pena, ${dados.nome.split(' ')[0]}! Vamos sentir sua falta ♡`;
    ok.classList.remove('show');void ok.offsetWidth;ok.classList.add('show');
    if(vai) confetti();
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
