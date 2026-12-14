import { moments, order, events } from './data/allegiances.js';

const workIds = ['horus-rising', 'false-gods', 'galaxy-in-flames', 'flight-of-the-eisenstein'];
const sourceUrls = [
  'https://wh40k.lexicanum.com/wiki/Horus_Rising_(Novel)#Plot_Summary',
  'https://wh40k.lexicanum.com/wiki/False_Gods_(Novel)#Plot_Summary',
  'https://wh40k.lexicanum.com/wiki/Galaxy_in_Flames_(Novel)#Plot_Summary',
  'https://www.blacklibrary.com/Downloads/Product/PDF/e/eisenstein.pdf#page=2'
];
const artworkFiles = {'sons-of-horus': 'sons-of-horus', 'emperors-children': 'emperors-children', 'death-guard': 'death-guard', 'world-eaters': 'world-eaters', 'luna-wolves': 'luna-wolves', 'Mortarion': 'mortarion', 'Fulgrim': 'fulgrim'};

export function mountAllegiances(container, records, progress, showAll, finished) {
  const panel = document.createElement('div');
  panel.className = 'allegiances';
  panel.innerHTML = `<div class="book-controls"><label>Book<select id="book"></select></label><label>Story moment<select id="moment"></select></label></div>
<div class="controls"><button id="prev" aria-label="Earlier moment">Earlier</button><input type="range" min="0" id="time" aria-label="Chronology"><button id="next" aria-label="Later moment">Later</button></div>
<p id="note" aria-live="polite"></p><div class="roster"></div>
<p class="muted">Selected cast at this point. Red death notes appear only after confirmation. Tap an image to enlarge it. The uniform shows Legion colours. Individual portraits may show earlier armour. Initials mark missing portraits.</p>
<details><summary>Chapter references and artwork</summary><p id="refs"></p><a id="moment-source">Source for this moment</a>
<a href="https://www.warhammer-community.com/en-gb/articles/0helqmal/saturnine-how-to-prepare-for-the-new-edition-of-the-horus-heresy/">Legion colour plates · Warhammer Community</a>
<a href="https://i.pinimg.com/originals/f5/66/4f/f5664f6da420dce3ae807f668552586e.jpg">Luna Wolves illustration · visual reference</a>
<div id="portrait-credits"></div></details>
<dialog><button aria-label="Close">×</button><img alt=""><p></p></dialog>
`;
  container.append(panel);
  const modal = panel.querySelector('dialog');
  modal.querySelector('button').onclick = () => modal.close();
  const books = workIds.map(id => records.works.get(id).name);
  books[3] += ' · opening';
  const art = Object.fromEntries(Object.entries(artworkFiles).map(([key, file]) =>
    [key, 'assets/allegiances/' + file + '.webp']));
  const profileIds = new Set(records.characters.keys());
  const credits = panel.querySelector('#portrait-credits');
  for (const key of ['horus', 'loken', 'torgaddon', 'abaddon', 'aximand', 'angron', 'saul-tarvitz', 'lucius', 'nathaniel-garro']) {
    const portrait = records.artwork.get(records.characters.get(key)?.artwork);
    if (!portrait || portrait.credit.startsWith('AI-generated')) continue;
    art[key] = portrait.url;
    const credit = document.createElement('a');
    credit.href = portrait.sourceUrl ?? portrait.url;
    credit.textContent = portrait.name + ' · ' + portrait.credit;
    credits.append(credit);
  }
  for (const [name, file] of [['Mortarion', 'Mortarion_Galaxy_in_Flames.jpg'], ['Fulgrim', 'FulgrimArtNew.jpg']]) {
    const credit = document.createElement('a');
    credit.href = 'https://wh40k.lexicanum.com/wiki/File:' + file;
    credit.textContent = name + ' · illustration via Lexicanum';
    credits.append(credit);
  }
  const get=id=>panel.querySelector("#"+id);
  const [book,moment,time]=['book','moment','time'].map(get);
  const availableOrder = order.filter(i => {
    const work = workIds[moments[i][0]];
    return showAll || finished(work) || (i === 9 && progress[work] === 'listening');
  });
  if (!availableOrder.length) {
    panel.textContent = 'Mark a covered book finished in the reading guide to unlock its story moments.';
    return;
  }
  const allowedBooks = new Set(availableOrder.map(i => moments[i][0]));
  books.forEach((title, i) => {
    if (allowedBooks.has(i)) book.add(new Option((i+1)+' · '+title, i));
  });
  time.max = availableOrder.length - 1;
  let checkpoint;
  function person(name,role,key){
   const event=events[name];
   const note=event && checkpoint!==9 && checkpoint>=event[0] ? '<span class="status '+(event[2]?'dead':'')+'">'+event[1]+'</span>':'';
   const initials=name.split(' ').map(word=>word[0]).join('');
   const face=art[key]?'<img alt="'+name+'" src="'+art[key]+'">':'<span class="initials">'+initials+'</span>';
   const label = profileIds.has(key) ? '<a href="#characters/'+key+'">'+name+'</a>' : name;
   return '<div class="person">'+face+'<div><b>'+label+'</b><em>'+role+'</em>'+note+'</div></div>';
  }
  function side(title,people,tone=''){
   return '<div class="side '+tone+'"><h4>'+title+'</h4>'+people.join('')+'</div>';
  }
  const emperor=people=>side('For the Emperor',people);
  const horus=people=>side('With Horus',people,'red');
  function legion(number,name,key,colours,groups,detail=''){
   return '<article><figure><img class="'+(key==='luna-wolves'?'wolf':'')+'" src="'+art[key]+'" alt="'+name+' · '+colours+'"></figure><div><h2><span>'+number+'</span>'+name+'</h2><p class="uniform">'+colours+'</p><div class="sides">'+groups.join('')+'</div><aside>'+detail+'</aside></div></article>';
  }
  function show(i){
   checkpoint=i;
   const [b,,description,source]=moments[i];
   book.value=b;moment.replaceChildren();
   for (const j of availableOrder) {
    const [volume, label] = moments[j];
    if (volume === b) moment.add(new Option(label, j));
   }
   moment.value=i;const position = availableOrder.indexOf(i);
   time.value = position;
   get('prev').disabled = position === 0;
   get('next').disabled = position === availableOrder.length - 1;
   get('note').textContent=description;
   const sourceLink = get('moment-source');
   sourceLink.href = sourceUrls[b];
   get('refs').textContent=books[b]+' · '+source+'. '+(b===3?'Relative placement before Isstvan III. The slider position against Book 2 is approximate.':'Ranks and affiliations from the novels’ Dramatis Personae.');
   const commander=person('Horus Lupercal','Warmaster · Primarch','horus');
   const pair1=[person('Garviel Loken','10th Company','loken'),person('Tarik Torgaddon','2nd Company','torgaddon')];
   const pair2=[person('Ezekyle Abaddon','First Captain','abaddon'),person('Horus Aximand','“Little Horus” · 5th Company','aximand')];
   const qruze=person('Iacton Qruze','3rd Company captain');
   const vipus=person('Nero Vipus','Locasta Squad · Loken’s 10th');
   const officers=[person('Serghar Targost','7th Company · Lodge Master'),person('Luc Sedirae','13th Company captain')];
   function section(title,groups){
    return '<h3 class="group-title">'+title+'</h3><div class="sides">'+groups.join('')+'</div>';
   }
   let council,others;
   if(i===2) council=[side('Oppose the Lodge',pair1,'neutral'),side('Support the Lodge',pair2,'neutral')];
   else if(i<4) council=[side(i===3?'Allegiances still unclear':'Four advisers to the Warmaster',pair1.concat(pair2),'neutral')];
   else council=[emperor(pair1),horus(pair2)];
   if(i<4) others=[side('Officers and squad leaders',[qruze,vipus],'neutral')];
   else if(i<6) others=[emperor([vipus]),side('Position unclear',[qruze],'neutral')];
   else others=[emperor([qruze,vipus]),...(i>=7?[horus(officers)]:[])];
   const command=i===2?side('Critically wounded',[commander],'neutral'):i>=3?horus([commander]):side('Leads the Great Crusade',[commander],'neutral');
   let content=legion('XVI',i?'Sons of Horus':'Luna Wolves',i?'sons-of-horus':'luna-wolves',i?'Sea green and black · formerly Luna Wolves':'White and black',[command]);
   content=content.replace('<aside>',section('The Mournival · four captains',council)+section('Elsewhere in the Legion',others)+'<aside>');
   if(i===9){
    content=legion('XIV','Death Guard','death-guard','Ivory with green shoulders',[
     side('Primarch',[person('Mortarion','Commands the Death Guard','Mortarion')],'neutral'),
     side('Aboard the Endurance',[person('Nathaniel Garro','Battle-Captain · 7th Company','nathaniel-garro'),person('Temeter','Captain · with Garro'),person('Typhon','First Captain'),person('Grulgor','2nd Company')],'neutral')
    ],'This gathering takes place before the Isstvan III purge.');
   }
   if(b===2){
   const left=[person('Saul Tarvitz',i<5?'Investigates the fleet':i===5?'Warns the city':'Leads the defence','saul-tarvitz')];
   const right=[person('Fulgrim','Primarch','Fulgrim'),person('Eidolon','Lord Commander')];
   (i>=7?right:left).push(person('Lucius',i>=7?'13th Company':i>=5?'Relays the warning':'Fights in the first wave','lucius'));
   content+=legion('III','Emperor’s Children','emperors-children','Purple and gold',[emperor(left),horus(right)],'');
   content+=legion('XII','World Eaters','world-eaters','White with blue shoulders',[emperor([person('Captain Ehrlen',i>=6?'Faces his own primarch':'Leads the first wave')]),horus([person('Angron',i>=6?'Primarch · attacks the survivors':'Primarch','angron'),...(i>=7?[person('Khârn','Fights Loken')]:[])])],i>=6?'Angron lands without waiting for Horus’s orders. His attack draws the other Legions into a ground war.':'');
   content+=legion('XIV','Death Guard','death-guard','Ivory with green shoulders',[emperor([person('Nathaniel Garro',i>=5?'Protects Tarvitz’s flight':'Commands the Eisenstein','nathaniel-garro')]),horus([person('Mortarion','Primarch','Mortarion')])]);
   }
   if(i>=6){
   content+='<section><h2>The escape from the flagship</h2><p class="uniform">No Legion affiliation · chapters 10–13</p><div class="sides">'+emperor([person('Euphrati Keeler','Imagist · foresees the attack','euphrati-keeler'),person('Kyril Sindermann','Iterator · helps Keeler escape','kyril-sindermann'),person('Mersadie Oliton','Documentarist')])+horus([person('Maggard','Pursues the civilians')])+'</div><aside>Qruze leads the three civilians to Garro’s ship, the Eisenstein.</aside></section>';
   }
   panel.querySelector('.roster').innerHTML=content;
   panel.querySelectorAll('.roster img').forEach(img=>{
   img.tabIndex=0;
   img.onclick=()=>{const modal=panel.querySelector('dialog');modal.querySelector('img').src=img.src;modal.querySelector('p').textContent=img.alt;modal.showModal()};
   img.onkeydown=e=>{if(e.key==='Enter')img.click()};
   });
  }
  book.onchange = () => show(availableOrder.findLast(i => moments[i][0] === Number(book.value)));
  moment.onchange=()=>show(+moment.value);
  time.oninput=()=>show(availableOrder[+time.value]);
  get('prev').onclick=()=>show(availableOrder[+time.value-1]);
  get('next').onclick=()=>show(availableOrder[+time.value+1]);
  show(availableOrder.at(-1));
}
