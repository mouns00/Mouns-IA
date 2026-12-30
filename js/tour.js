// Visite guidée à la première utilisation : [passer, suivant, compris, puis 5 bulles]
(()=>{
const T={fr:'Passer|Suivant|Compris|Ici : Messages, Papio (tes papiers), la voix et les devinettes.|Écris ici ta question, MOUNS te répond.|Pas envie d’écrire ? Touche le micro et dicte.|Ici tu parles avec MOUNS à voix haute.|Ajoute une photo, un fichier, ou crée une image.|Tes discussions, tes outils et les réglages sont ici.',
en:'Skip|Next|Got it|Here: Messages, Papio (your documents), voice and riddles.|Type your question here and MOUNS answers.|Don’t feel like typing? Tap the mic and dictate.|Talk with MOUNS out loud here.|Add a photo or a file, or create an image.|Your chats, tools and settings are here.',
ar:'تخطٍّ|التالي|فهمت|هنا: الرسائل، Papio (أوراقك)، الصوت والألغاز.|اكتب سؤالك هنا وسيجيبك MOUNS.|لا تريد الكتابة؟ المس الميكروفون وتكلّم.|هنا تتحدث مع MOUNS بصوتك.|أضف صورة أو ملفاً أو أنشئ صورة.|محادثاتك وأدواتك والإعدادات هنا.',
es:'Omitir|Siguiente|Entendido|Aquí: Mensajes, Papio (tus papeles), voz y adivinanzas.|Escribe aquí tu pregunta y MOUNS responde.|¿Sin ganas de escribir? Toca el micro y dicta.|Aquí hablas con MOUNS en voz alta.|Añade una foto o un archivo, o crea una imagen.|Tus chats, herramientas y ajustes están aquí.',
de:'Überspringen|Weiter|Verstanden|Hier: Nachrichten, Papio (deine Unterlagen), Sprache und Rätsel.|Schreib hier deine Frage, MOUNS antwortet.|Keine Lust zu tippen? Tippe aufs Mikro.|Hier sprichst du laut mit MOUNS.|Foto oder Datei hinzufügen oder ein Bild erstellen.|Chats, Werkzeuge und Einstellungen sind hier.',
it:'Salta|Avanti|Capito|Qui: Messaggi, Papio (i tuoi documenti), voce e indovinelli.|Scrivi qui la tua domanda, MOUNS risponde.|Non vuoi scrivere? Tocca il microfono.|Qui parli con MOUNS a voce alta.|Aggiungi foto o file, o crea un’immagine.|Chat, strumenti e impostazioni sono qui.',
pt:'Saltar|Seguinte|Entendi|Aqui: Mensagens, Papio (os teus papéis), voz e adivinhas.|Escreve aqui a tua pergunta e o MOUNS responde.|Sem vontade de escrever? Toca no micro.|Aqui falas com o MOUNS em voz alta.|Junta uma foto ou ficheiro, ou cria uma imagem.|Conversas, ferramentas e definições estão aqui.',
tr:'Geç|İleri|Tamam|Burada: Mesajlar, Papio (belgelerin), ses ve bilmeceler.|Sorunu buraya yaz, MOUNS cevaplasın.|Yazmak istemiyor musun? Mikrofona dokun ve söyle.|Burada MOUNS ile sesli konuşursun.|Fotoğraf veya dosya ekle ya da görsel oluştur.|Sohbetlerin, araçların ve ayarların burada.'};
const ids=['inp','bMic','bVoice','bPlus','bMenu'],$=i=>i==='tuiles'?document.querySelector('.tiles'):document.getElementById(i);
if(localStorage.getItem('mouns.tour3'))return;
const box=document.createElement('div');box.id='tour';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.hidden=true;
box.innerHTML='<div id="beam"></div><div id="spot"></div><div id="tip"><span id="thead" dir="ltr"></span><p></p><div><button id="tskip"></button><div id="tnum" dir="ltr"></div><button id="tnext"></button></div></div>';
document.body.append(box);
let n=0,w;
function place(){if(box.hidden)return;const r=$(ids[n]).getBoundingClientRect(),p=$('spot').style,e=$('tip'),t=e.style,G=64;
 p.left=r.left-4+'px';p.top=r.top-4+'px';p.width=r.width+8+'px';p.height=r.height+8+'px';
 const up=r.top>innerHeight/2;t.top=up?'auto':r.bottom+G+'px';t.bottom=up?innerHeight-r.top+G+'px':'auto';
 const x=e.offsetLeft+24,y=e.offsetLeft+e.offsetWidth-24,l=r.left+4,m=r.right-4,b=$('beam').style;
 b.top=(up?r.top-G-2:r.bottom)+'px';b.height=G+2+'px';b.setProperty('--dir',up?'to top':'to bottom');
 b.clipPath=up?`polygon(${x}px 0,${y}px 0,${m}px 100%,${l}px 100%)`:`polygon(${l}px 0,${m}px 0,${y}px 100%,${x}px 100%)`}
function step(i){n=i;box.hidden=false;const e=$('tip');e.querySelector('p').textContent=w[3+i];$('thead').textContent='✦ 0'+(i+1);
 $('tskip').textContent=w[0];$('tnext').textContent=w[i<ids.length-1?1:2];$('tnum').innerHTML=ids.map((_,k)=>`<i class="${k<=i?'on':''}"></i>`).join('');
 place();e.classList.remove('in');void e.offsetWidth;e.classList.add('in');$('tnext').focus()}
const end=()=>{box.hidden=true;localStorage.setItem('mouns.tour3','1')};
$('tskip').onclick=end;$('tnext').onclick=()=>n<ids.length-1?step(n+1):end();
addEventListener('resize',place);addEventListener('keydown',e=>e.key==='Escape'&&!box.hidden&&end());
// attend la fin de l'écran d'entrée et que l'accueil soit libre
const wait=setInterval(()=>{const s=$('splash');if(s&&s.offsetParent!==null&&!s.classList.contains('out')&&getComputedStyle(s).display!=='none')return;
 if(document.querySelector('.sheet.open')||!ids.every(i=>$(i)&&$(i).offsetWidth))return;
 clearInterval(wait);const l=((typeof UIL!=='undefined'&&UIL)||navigator.language).slice(0,2);w=(T[l]||TOURPLUS[l]||T.en).split('|');w.splice(3,1);setTimeout(()=>step(0),600)},500);
})();
