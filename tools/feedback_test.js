const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');const errs=[];
const w=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.addEventListener('error',e=>errs.push(e.message));w.print=()=>{};w.scrollTo=()=>{};w.__FP_NOGATE=true;w.Element.prototype.scrollIntoView=()=>{};}}).window;
const ev=s=>w.eval(s),d=w.document;let ok=0,bad=0;const T=(n,c)=>{if(c)ok++;else{bad++;console.log('FALHA:',n);}};
const tick=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
ev("seedDemo('lp')");
const mk=(act)=>{const b=d.createElement('button');b.dataset.act=act;b.className='btn';b.textContent='Teste';d.body.appendChild(b);return b;};
// toast tipado, com ícone e papel acessível
ev("toast('Salvo','ok')");let t=d.querySelector('#toast .tst.ok');T('toast ok com ícone',!!t&&t.querySelector('.tst-i').textContent==='✔'&&t.getAttribute('role')==='status');
ev("toast('Falhou','err')");t=d.querySelector('#toast .tst.err');T('toast erro com role=alert',!!t&&t.getAttribute('role')==='alert');
ev("toast('Atenção','warn')");T('toast aviso (warn→wrn)',!!d.querySelector('#toast .tst.wrn'));
ev("toast('Info')");T('toast info padrão',!!d.querySelector('#toast .tst.info'));
ev("toast('Info')");T('toast repetido não duplica',d.querySelectorAll('#toast .tst.info').length===1);
d.querySelector('#toast .tst.wrn').click();T('toast fecha ao clicar',!d.querySelector('#toast .tst.wrn'));
// clique síncrono: realce
ev("ACT.__s=()=>{}");let b=mk('__s');b.click();T('clique síncrono recebe realce',b.classList.contains('pressed'));
// síncrono com erro: aviso de falha, sem estourar
ev("ACT.__e=()=>{throw new Error('boom')}");b=mk('__e');const ce=w.console.error;w.console.error=()=>{};b.click();w.console.error=ce;
T('erro síncrono vira toast de erro',[...d.querySelectorAll('#toast .tst.err')].some(x=>/boom/.test(x.textContent)));
// assíncrono: busy, bloqueia duplo clique, restaura e confirma
ev("window.__n=0;ACT.__a=()=>new Promise(r=>setTimeout(()=>{window.__n++;r();},60))");b=mk('__a');b.click();
T('assíncrono entra em andamento',b.classList.contains('busy')&&b.disabled&&b.getAttribute('aria-busy')==='true');
b.disabled=false;b.click();await tick(120);T('duplo clique não executa duas vezes',ev('window.__n')===1);
T('assíncrono restaura o botão',!b.classList.contains('busy')&&!b.disabled&&!b.hasAttribute('aria-busy'));
T('assíncrono sem toast ganha "Concluído"',[...d.querySelectorAll('#toast .tst.ok')].some(x=>/Concluído/.test(x.textContent)));
// assíncrono que já avisa: não duplica
ev("ACT.__a2=()=>new Promise(r=>setTimeout(()=>{toast('Feito por mim','ok');r();},20))");b=mk('__a2');const n0=d.querySelectorAll('#toast .tst.ok').length;b.click();await tick(80);
T('não duplica aviso próprio',![...d.querySelectorAll('#toast .tst.ok')].some(x=>/Concluído: Teste/.test(x.textContent)&&x.dataset.m.includes('__a2')));
// assíncrono rejeitado
ev("ACT.__r=()=>Promise.reject(new Error('rede'))");b=mk('__r');w.console.error=()=>{};b.click();await tick(30);w.console.error=ce;
T('rejeição vira toast de falha e libera botão',[...d.querySelectorAll('#toast .tst.err')].some(x=>/rede/.test(x.textContent))&&!b.classList.contains('busy'));
// botão originalmente desabilitado volta desabilitado
ev("ACT.__d=()=>new Promise(r=>setTimeout(r,10))");b=mk('__d');ev("btnBusy(document.querySelector('[data-act=__d]'),true)");ev("btnBusy(document.querySelector('[data-act=__d]'),false)");T('btnBusy restaura estado',!b.disabled);
T('sem erros globais',errs.length===0);
console.log('FEEDBACK_TEST ok='+ok+' falhas='+bad);process.exit(bad?1:0);})();
