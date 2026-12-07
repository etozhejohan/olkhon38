'use strict';
// Отдельный учебный интерфейс. Состояние существует только в памяти этой страницы.
const $ = selector => document.querySelector(selector);
const main = $('#main'), dialog = $('#dialog');
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon = (id, cls='') => '<svg class="'+cls+'" aria-hidden="true"><use href="media/icons.svg#i-'+id+'"/></svg>';
const sections = {
  overview:['Обзор','dashboard'], requests:['Заявки','inbox'], tours:['Экскурсии и цены','ticket'],
  media:['Фото и видео','image'], contacts:['Контакты','phone'], seo:['Поиск и SEO','search']
};
const pictures = [
  ['hivus-na-zerkalnom-ldu-rassvet.webp','Рассвет на льду'],
  ['skalisty-bereg-olkhona-s-katera-480.webp','Берег Ольхона'],
  ['stupa-prosvetleniya-ogoy-480.webp','Остров Огой'],
  ['gosti-zimoy-na-baikale-480.webp','Зимняя прогулка'],
  ['sapy-na-malom-more-480.webp','На сапах по Малому Морю'],
  ['gosti-na-katere-baikal-480.webp','Прогулка на катере'],
  ['hivus-na-rassvete-poster-768.webp','Хивус на рассвете','hivus-na-rassvete-480.mp4']
];
const examples = () => ({
  tours:[
    {name:'Рассвет на льду Байкала',season:'Зима',price:'4500',time:'3 часа',photo:'0',desc:'Встречаем первые лучи солнца на льду, гуляем у скал и пьём горячий чай.',visible:true},
    {name:'К скалам Ольхона на катере',season:'Лето',price:'6000',time:'5 часов',photo:'1',desc:'Выходим из Хужира и идём вдоль скалистого берега с остановками в бухтах.',visible:true},
    {name:'Остров Огой',season:'Круглый год',price:'3500',time:'4 часа',photo:'2',desc:'Поднимаемся к ступе Просветления и любуемся панорамой Малого Моря.',visible:true}
  ],
  requests:[
    {guest:'Гость № 1',tour:'Рассвет на льду Байкала',party:'2 взрослых',status:'Новая'},
    {guest:'Гость № 2',tour:'Остров Огой',party:'Семья из трёх человек',status:'В работе'},
    {guest:'Гость № 3',tour:'К скалам Ольхона на катере',party:'4 взрослых',status:'Завершена'}
  ],
  contacts:{phone:'+7 000 000-00-00',mail:'guest@example.org',address:'Посёлок Хужир, остров Ольхон',hours:'Каждый день с 09:00 до 20:00'},
  seo:{title:'Экскурсии по Ольхону и Байкалу | ОЛЬХОН38',description:'Зимой отправляйтесь на хивусе к ледяным пещерам, летом исследуйте берега Ольхона на катере. Маршруты, цены и расписание экскурсий.'}
});
let state=examples(), filter='all', timer;
const statuses=['Новая','В работе','Завершена'];
const photo = (i, alt='') => '<img src="media/'+pictures[i][0]+'" alt="'+esc(alt)+'">';
const money = n => Number(n).toLocaleString('ru-RU')+' ₽';
const navLink = (id,label) => '<a href="#'+id+'" data-page="'+id+'">'+icon(sections[id][1])+'<span>'+(label||sections[id][0])+'</span></a>';
const link = (id,text) => '<a class="link" href="#'+id+'">'+text+icon('arrow-right')+'</a>';
const heading = (title,sub) => '<div class="intro"><h1>'+title+'</h1><p>'+sub+'</p></div>';
const chip = s => '<span class="chip" data-status="'+esc(s)+'">'+esc(s)+'</span>';
const field = (key,label,value,kind='text',extra='') => '<label>'+label+(kind==='textarea'?'<textarea name="'+key+'" required maxlength="400">'+esc(value)+'</textarea>':'<input type="'+kind+'" name="'+key+'" value="'+esc(value)+'" required maxlength="100" '+extra+'>')+'</label>';
const option = (value,label,current) => '<option value="'+esc(value)+'"'+(String(current)===String(value)?' selected':'')+'>'+esc(label)+'</option>';
const select = (key,label,options) => '<label>'+label+'<select name="'+key+'">'+options+'</select></label>';
function toast(text) {
  clearTimeout(timer); $('#toast').textContent=text;
  timer=setTimeout(()=>$('#toast').textContent='',3400);
}
function modal(title,body) {
  $('#dialogBody').innerHTML='<div class="head"><h2 id="dialogTitle">'+esc(title)+'</h2><button class="close" data-close aria-label="Закрыть">'+icon('close')+'</button></div>'+body;
  dialog.showModal();
}
dialog.addEventListener('close',()=>$('#dialogBody').replaceChildren());
dialog.addEventListener('click',e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close()}});
$('#side').innerHTML=navLink('overview')+navLink('requests')+'<div class="group">Редактирование</div>'+['tours','media','contacts','seo'].map(id=>navLink(id)).join('');
$('#bottom').innerHTML=navLink('overview')+navLink('tours','Туры')+navLink('media','Медиа')+navLink('requests')+'<button id="more">'+icon('more')+'Ещё</button>';
function mark(id) {
  document.querySelectorAll('[data-page],#more').forEach(el=>{
    const active=el.id==='more'?['contacts','seo'].includes(id):el.dataset.page===id;
    if(active) el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');
  });
}
function rows(limit=3) {
  return state.requests.slice(0,limit).map((r,i)=>'<button class="request" data-request="'+i+'"><span><b>'+r.guest+'</b><small>'+r.tour+'</small></span>'+chip(r.status)+icon('chevron-right')+'</button>').join('');
}
function overview() {
  const shortcuts={tours:'Маршруты, стоимость и время',media:'Галерея и обложки туров',contacts:'Телефон, адрес и часы работы',seo:'Вид сайта в поисковой выдаче'};
  return '<div class="banner"><span class="eyebrow">Ольхон38 · Обзор</span><h1>Управление сайтом</h1><p>Выберите, что хотите изменить, или откройте пример заявки гостя.</p></div>'+
    '<section><div class="head"><h2>Быстрые действия</h2></div><div class="shortcuts">'+Object.keys(shortcuts).map(id=>'<a class="shortcut" href="#'+id+'"><span class="ico">'+icon(sections[id][1])+'</span>'+icon('arrow-right','arrow')+'<b>'+sections[id][0]+'</b><small>'+shortcuts[id]+'</small></a>').join('')+'</div></section>'+
    '<div class="grid"><section class="panel"><div class="head"><h2>Примеры заявок</h2>'+link('requests','Все заявки')+'</div>'+rows(2)+'</section>'+
    '<section class="panel"><div class="head"><h2>Медиатека</h2>'+link('media','Все материалы')+'</div><div class="thumbs">'+[0,1,2,3,4,5].map(i=>'<button data-picture="'+i+'" aria-label="'+pictures[i][1]+'">'+photo(i)+'</button>').join('')+'</div></section></div>';
}
function tours() {
  return heading('Экскурсии и цены','Выберите маршрут, чтобы примерить другую цену, описание или обложку. Здесь приведены учебные цены.')+
    '<div class="stack">'+state.tours.map((t,i)=>'<a class="tile" href="#tours/'+i+'">'+photo(t.photo)+'<span><b>'+esc(t.name)+'</b><small>'+esc(t.season)+' · '+esc(t.time)+' · '+money(t.price)+'</small>'+(!t.visible?chip('Скрыта'):'')+'</span><span class="link">'+icon('edit')+'<span>Изменить</span></span></a>').join('')+'</div>';
}
function editor(id,i) {
  const t=id==='tours'?state.tours[i]:state[id];
  let title,sub,fields;
  if(id==='tours'){
    title='Карточка экскурсии';
    sub='Поменяйте текст или цену и посмотрите, как будет выглядеть карточка.';
    fields=field('name','Название',t.name)+field('price','Цена за человека, ₽',t.price,'number','min="0" max="9999999" step="1"')+
      field('time','Продолжительность',t.time)+select('season','Сезон',['Зима','Лето','Круглый год'].map(x=>option(x,x,t.season)).join(''))+
      select('photo','Обложка',pictures.slice(0,6).map((x,j)=>option(j,x[1],t.photo)).join(''))+field('desc','Короткое описание',t.desc,'textarea')+
      '<label class="check"><input type="checkbox" name="visible" '+(t.visible?'checked':'')+'>Показывать экскурсию</label>';
  }else if(id==='contacts'){
    title='Контакты'; sub='Попробуйте изменить часы работы. Для проверки используйте только вымышленные данные.';
    fields=field('phone','Телефон',t.phone,'tel')+field('mail','Почта',t.mail,'email')+field('address','Место встречи',t.address)+field('hours','Часы работы',t.hours);
  }else{
    title='Поиск и SEO'; sub='Пример того, как главная страница может выглядеть в поиске. Поисковик может выбрать другой текст.';
    fields=field('title','Заголовок страницы',t.title)+field('description','Описание страницы',t.description,'textarea');
  }
  main.innerHTML=(id==='tours'?link('tours','Все экскурсии'):'')+heading(title,sub)+'<div class="split"><form class="panel editor" autocomplete="off">'+fields+'<div class="buttons"><button class="action" type="submit">Применить в демо</button><button type="reset" class="quiet">Отменить ввод</button></div><small>Публичный сайт не изменится.</small></form><section><div class="head"><h2>Предпросмотр</h2></div><div id="sample"></div></section></div>';
  const form=main.querySelector('form');
  function read(){
    const v=Object.fromEntries(new FormData(form));if(id==='tours')v.visible=form.elements.visible.checked;return v;
  }
  function preview(){
    const v=read();
    $('#sample').innerHTML=id==='tours'?'<article class="preview">'+photo(v.photo)+'<div>'+chip(v.visible?v.season:'Скрыта')+'<h2>'+esc(v.name)+'</h2><p>'+esc(v.desc)+'</p><small>'+esc(v.time)+'</small><div class="price">'+money(v.price)+'</div></div></article>':
      id==='contacts'?'<article class="panel result"><h2>Связаться с нами</h2><p>'+esc(v.phone)+'</p><p>'+esc(v.mail)+'</p><p>'+esc(v.address)+'</p><p>'+esc(v.hours)+'</p></article>':
      '<article class="panel result"><small>example.org</small><h3>'+esc(v.title)+'</h3><p>'+esc(v.description)+'</p></article><p class="length">Заголовок — '+v.title.length+' знаков, описание — '+v.description.length+'.</p>';
  }
  form.addEventListener('input',preview);
  form.addEventListener('reset',()=>requestAnimationFrame(preview));
  form.addEventListener('submit',e=>{
    e.preventDefault();Object.assign(t,read());toast('Изменения применены только в демоверсии.');
    if(id==='tours')location.hash='tours';else render();
  });
  preview();
}
function media() {
  return heading('Фото и видео','Откройте материал для просмотра. Выбрать фотографию для обложки можно в карточке экскурсии.')+
    '<section><div class="tabs" aria-label="Фильтр материалов">'+[['all','Все'],['photo','Фото'],['video','Видео']].map(([id,label])=>'<button data-filter="'+id+'" aria-pressed="'+(id===filter)+'">'+label+'</button>').join('')+'</div><div class="library">'+pictures.map((x,i)=>filter!=='all'&&filter!==(x[2]?'video':'photo')?'':'<button class="file" data-picture="'+i+'">'+photo(i)+'<b>'+x[1]+'</b><small>'+icon(x[2]?'play':'image')+' '+(x[2]?'Видео':'Фото')+'</small></button>').join('')+'</div></section>';
}
function render(){
  if(dialog.open)dialog.close();
  const [key,index]=location.hash.slice(1).split('/');
  const id=Object.hasOwn(sections,key)?key:'overview';
  $('#location').textContent=sections[id][0];document.title=sections[id][0]+' · Демоверсия ОЛЬХОН38';
  mark(id);
  if(id==='overview')main.innerHTML=overview();
  else if(id==='requests')main.innerHTML=heading('Заявки','Все заявки ниже вымышлены. Откройте любую, чтобы попробовать сменить статус.')+'<section class="panel">'+rows()+'</section>';
  else if(id==='media')main.innerHTML=media();
  else if(id==='tours'&&(!/^\d+$/.test(index)||!state.tours[Number(index)]))main.innerHTML=tours();
  else editor(id,Number(index));
  window.scrollTo(0,0);main.focus({preventScroll:true});
}
document.addEventListener('click',e=>{
  const el=e.target.closest('button,a');if(!el)return;
  if(el.matches('.skip')){e.preventDefault();main.focus();return}
  if(el.matches('a[data-page]')&&dialog.open)dialog.close();
  if(el.matches('[data-close]'))dialog.close();
  if(el.id==='more'){modal('Разделы','<nav>'+Object.keys(sections).map(id=>navLink(id)).join('')+'</nav>');mark(location.hash.slice(1).split('/')[0]||'overview')}
  if(el.id==='reset')modal('Сбросить изменения?','<p>Все учебные значения вернутся к исходным. Публичный сайт останется без изменений.</p><div class="buttons"><button class="action" id="confirmReset">Сбросить демо</button><button class="quiet" data-close>Отмена</button></div>');
  if(el.id==='confirmReset'){state=examples();filter='all';dialog.close();render();toast('Исходные примеры восстановлены.')}
  if(el.dataset.filter){filter=el.dataset.filter;main.innerHTML=media();main.querySelector('[data-filter="'+filter+'"]').focus({preventScroll:true})}
  if(el.dataset.picture!==undefined){
    const i=Number(el.dataset.picture),x=pictures[i];modal(x[1],x[2]?'<video controls playsinline preload="metadata" poster="media/'+x[0]+'" src="media/'+x[2]+'"></video>':photo(i,x[1]));
  }
  if(el.dataset.request!==undefined){
    const i=Number(el.dataset.request),r=state.requests[i];
    modal(r.guest+' · учебная заявка','<h3>'+r.tour+'</h3><p>'+r.party+'</p><label>Статус заявки<select id="status">'+statuses.map(s=>option(s,s,r.status)).join('')+'</select></label><button class="action" data-status-for="'+i+'">Применить в демо</button>');
  }
  if(el.dataset.statusFor!==undefined){state.requests[Number(el.dataset.statusFor)].status=$('#status').value;dialog.close();render();toast('Статус изменён только в демоверсии.')}
});
window.addEventListener('hashchange',render);
window.addEventListener('pageshow',e=>{if(e.persisted)render()});
render();
