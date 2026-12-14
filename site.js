'use strict';
const one = (q, root=document) => root.querySelector(q);
const all = (q, root=document) => Array.from(root.querySelectorAll(q));
const root = document.documentElement;
const langZh = () => root.lang === 'zh-CN';
const local = (english, chinese) => langZh() ? chinese : english;
const papers = all('.papers article');
const modal = one('#citation');
const note = one('#notice');
const body = one('#citation-body');
let selected = null;

function setLanguage(zh) {
  root.lang = zh ? 'zh-CN' : 'en';
  document.title = local('Baoping Tao · 陶宝平 | Nanjing University of Aeronautics and Astronautics', '陶宝平 · Baoping Tao | 南京航空航天大学');
  one('nav').ariaLabel = local('Sections','站点导航');
  one('.filter').ariaLabel = local('Filter publications by language','选择论文原文语言');
  one('.close').ariaLabel = local('Close','关闭');
  one('.school a').href = zh ? 'https://cem.nuaa.edu.cn/' : 'https://cem.nuaa.edu.cn/en/';
  papers.forEach(paper => {
    const title = getField(paper, 'h3');
    one('.action',paper).ariaLabel = local('Read ','查看原文 ')+title;
    one('.cite',paper).ariaLabel = local('Cite ','引用 ')+title;
  });
  updateNavigation();
}
function getField(paper, field) {
  const el=one(field,paper);
  return (one(local('.en','.zh'),el) || el).textContent.trim();
}
one('#language').addEventListener('click', () => {
  setLanguage(!langZh());
  try { localStorage.setItem('tao-language', root.lang); } catch (e) {}
});
all('[data-filter]').forEach(button => button.addEventListener('click', () => {
  const filter = button.dataset.filter;
  all('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  papers.forEach(p => { p.hidden = filter !== 'all' && filter !== p.dataset.kind; });
  updateNavigation();
}));
function citation(paper, bib) {
  const {doi,volume,number,pages} = paper.dataset;
  const title = getField(paper,'h3');
  const authors = getField(paper,'.authors');
  const journal = getField(paper,'i');
  const year = getField(paper,'time');
  const hasChinese = paper.dataset.kind === 'zh';
  const zhRef = hasChinese && langZh();
  if (!bib) {
    return authors+' ('+year+'). '+title+'. '+journal+', '+volume+(number?'('+number+')':'')+', '+pages+'.'+(hasChinese&&!langZh()?' (In Chinese)':'')+' https://doi.org/'+doi;
  }
  const bibnames = zhRef ? authors.split('、').map(n=>'{'+n+'}') : authors.split(', ').map(n=>n.split(' ').reverse().join(', '));
  const fields = {
    author: bibnames.join(' and '),
    title:'{'+title+'}',
    journal: journal.replaceAll('&','\\&').replace('—','---'),
    year, volume, number, pages: pages.replace('–','--'),
    note: (hasChinese&&!langZh())?'In Chinese':'',
    doi
  };
  return '@article{'+paper.id+',\n'+Object.entries(fields).filter(([,v])=>v).map(([k,v])=>'  '+k+' = {'+v+'}').join(',\n')+'\n}';
}
function showFormat(bib){
  all('[data-format]').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.format==='bib')===bib)));
  body.textContent=citation(selected,bib);
  body.classList.toggle('bib',bib);
  note.textContent='';
}
papers.forEach(paper => one('.cite',paper).addEventListener('click',()=>{
  selected=paper;
  showFormat(false);
  modal.showModal();
}));
all('[data-format]').forEach(button=>button.addEventListener('click',()=>showFormat(button.dataset.format==='bib')));
one('.close').addEventListener('click',()=>modal.close());
modal.addEventListener('click',e=>{
  if(e.target!==modal)return;
  const r=modal.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();
});
one('.copy').addEventListener('click',async()=>{
  let ok=false;
  try { await navigator.clipboard.writeText(body.textContent); ok=true; } catch(e) {
    const range=document.createRange();
    range.selectNodeContents(body);
    const sel=window.getSelection();
    sel.removeAllRanges();sel.addRange(range);
    try {ok=document.execCommand('copy');} catch(e){}
    if(ok) sel.removeAllRanges();
  }
  note.textContent=ok ? local('Citation copied','已复制') : local('Select the text and copy it manually.','请选中文字后手动复制。');
});
const sections=all('main section');
const anchors=all('nav a');
function updateNavigation(){
  const top=one('header').offsetHeight+80;
  const current=window.innerHeight+window.scrollY>=root.scrollHeight-3 ? sections.at(-1) : sections.filter(el=>el.getBoundingClientRect().top<=top).at(-1)||sections[0];
  anchors.forEach(a=>{
    if(a.hash==='#'+current.id)a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  });
}
let zn=false;
try {zn=localStorage.getItem('tao-language')==='zh-CN';}catch(e){}
setLanguage(zn);
window.addEventListener('scroll',updateNavigation,{passive:true});
window.addEventListener('resize',updateNavigation);
