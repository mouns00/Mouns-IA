// Visite guidée à la première utilisation : passer | suivant | compris | puis les 4 bulles
(()=>{
const T={fr:`Passer|Suivant|Compris|Écris ici ta question. Pas envie d’écrire ? Touche le micro, ou les barres pour parler.|Ta journée en un geste : météo, rendez-vous, papiers et infos.|Écris à tes amis et appelle-les. Tout est chiffré.|Tes papiers, ton argent, tes alarmes, tes démarches et les jeux sont ici.`,
en:`Skip|Next|Got it|Type your question here. Don’t feel like typing? Tap the mic, or the bars to talk.|Your day at a glance: weather, appointments, documents and news.|Message and call your friends. Everything is encrypted.|Your documents, money, alarms, paperwork and games are here.`,
ar:`تخطٍّ|التالي|فهمت|اكتب سؤالك هنا. لا تريد الكتابة؟ المس الميكروفون أو الأشرطة للتحدث.|يومك في لمسة واحدة: الطقس والمواعيد والأوراق والأخبار.|راسل أصدقاءك واتصل بهم. كل شيء مشفّر.|أوراقك ومالك ومنبّهاتك ومعاملاتك والألعاب هنا.`,
es:`Omitir|Siguiente|Entendido|Escribe aquí tu pregunta. ¿Sin ganas de escribir? Toca el micro, o las barras para hablar.|Tu día en un toque: tiempo, citas, papeles y noticias.|Escribe y llama a tus amigos. Todo está cifrado.|Tus papeles, tu dinero, tus alarmas, tus trámites y los juegos están aquí.`,
de:`Überspringen|Weiter|Verstanden|Schreib hier deine Frage. Keine Lust zu tippen? Tippe aufs Mikro oder auf die Balken zum Sprechen.|Dein Tag auf einen Blick: Wetter, Termine, Unterlagen und Nachrichten.|Schreib deinen Freunden und ruf sie an. Alles ist verschlüsselt.|Deine Unterlagen, dein Geld, deine Wecker, Behördengänge und Spiele sind hier.`,
it:`Salta|Avanti|Capito|Scrivi qui la tua domanda. Non hai voglia di scrivere? Tocca il microfono, o le barre per parlare.|La tua giornata in un tocco: meteo, appuntamenti, documenti e notizie.|Scrivi e chiama i tuoi amici. È tutto crittografato.|I tuoi documenti, i soldi, le sveglie, le pratiche e i giochi sono qui.`,
pt:`Saltar|Seguinte|Entendi|Escreve aqui a tua pergunta. Sem vontade de escrever? Toca no micro, ou nas barras para falar.|O teu dia num toque: tempo, compromissos, papéis e notícias.|Escreve e liga aos teus amigos. Está tudo encriptado.|Os teus papéis, dinheiro, alarmes, burocracias e jogos estão aqui.`,
tr:`Geç|İleri|Tamam|Sorunu buraya yaz. Yazmak istemiyor musun? Mikrofona ya da konuşmak için çubuklara dokun.|Günün tek dokunuşta: hava, randevular, belgeler ve haberler.|Arkadaşlarına yaz ve onları ara. Her şey şifreli.|Belgelerin, paran, alarmların, işlemlerin ve oyunlar burada.`,
nl:`Overslaan|Volgende|Begrepen|Typ hier je vraag. Geen zin om te typen? Tik op de microfoon, of op de balkjes om te praten.|Je dag in één tik: weer, afspraken, papieren en nieuws.|Schrijf en bel je vrienden. Alles is versleuteld.|Je papieren, geld, wekkers, administratie en spelletjes staan hier.`,
ru:`Пропустить|Далее|Понятно|Напиши вопрос здесь. Не хочется печатать? Нажми на микрофон или на полоски, чтобы говорить.|Твой день одним касанием: погода, встречи, документы и новости.|Пиши друзьям и звони им. Всё зашифровано.|Документы, деньги, будильники, оформление и игры — здесь.`,
uk:`Пропустити|Далі|Зрозуміло|Напиши запитання тут. Не хочеться друкувати? Торкнись мікрофона або смужок, щоб говорити.|Твій день одним дотиком: погода, зустрічі, документи й новини.|Пиши друзям і телефонуй їм. Усе зашифровано.|Документи, гроші, будильники, оформлення та ігри — тут.`,
pl:`Pomiń|Dalej|Rozumiem|Tu wpisz pytanie. Nie chce ci się pisać? Dotknij mikrofonu albo pasków, żeby mówić.|Twój dzień jednym dotknięciem: pogoda, wizyty, dokumenty i wiadomości.|Pisz do znajomych i dzwoń do nich. Wszystko jest szyfrowane.|Dokumenty, pieniądze, alarmy, sprawy urzędowe i gry są tutaj.`,
ro:`Sari|Înainte|Am înțeles|Scrie întrebarea aici. Nu ai chef să scrii? Atinge microfonul sau barele ca să vorbești.|Ziua ta dintr-o atingere: vreme, programări, acte și știri.|Scrie-le prietenilor și sună-i. Totul e criptat.|Actele, banii, alarmele, demersurile și jocurile sunt aici.`,
zh:`跳过|下一步|知道了|在这里输入问题。不想打字？点麦克风，或点声波条直接说话。|一键看今天：天气、预约、证件和新闻。|给朋友发消息、打电话，全程加密。|证件、钱、闹钟、办事和游戏都在这里。`,
ja:`スキップ|次へ|OK|ここに質問を入力。面倒ならマイクか、バーをタップして話してください。|今日をひと目で：天気、予定、書類、ニュース。|友だちにメッセージや電話。すべて暗号化されています。|書類、お金、アラーム、手続き、ゲームはここです。`,
hi:`छोड़ें|आगे|समझ गया|अपना सवाल यहाँ लिखें। लिखने का मन नहीं? माइक दबाएँ, या बोलने के लिए पट्टियाँ।|एक टैप में आपका दिन: मौसम, अपॉइंटमेंट, काग़ज़ और ख़बरें।|दोस्तों को लिखें और कॉल करें। सब कुछ एन्क्रिप्टेड है।|काग़ज़, पैसा, अलार्म, सरकारी काम और खेल यहाँ हैं।`,
fa:`رد شو|بعدی|فهمیدم|سؤالت را اینجا بنویس. حوصلهٔ نوشتن نداری؟ میکروفون یا نوارها را لمس کن و حرف بزن.|روزت با یک لمس: هوا، قرارها، مدارک و خبرها.|به دوستانت پیام بده و زنگ بزن. همه‌چیز رمزگذاری شده است.|مدارک، پول، زنگ‌ها، کارهای اداری و بازی‌ها اینجاست.`,
id:`Lewati|Lanjut|Mengerti|Tulis pertanyaanmu di sini. Malas mengetik? Ketuk mikrofon, atau batang suara untuk bicara.|Harimu dalam sekali ketuk: cuaca, janji, dokumen, dan berita.|Kirim pesan dan telepon temanmu. Semuanya terenkripsi.|Dokumen, uang, alarm, urusan, dan permainan ada di sini.`,
sw:`Ruka|Endelea|Nimeelewa|Andika swali lako hapa. Hutaki kuandika? Gusa kipaza sauti, au mistari ili uongee.|Siku yako kwa mguso mmoja: hali ya hewa, miadi, karatasi na habari.|Waandikie na wapigie marafiki. Kila kitu kimesimbwa.|Karatasi zako, pesa, kengele, shughuli na michezo vipo hapa.`};
const ids=['.box','.day','#bMsg','#dock [data-go=hub]'],$=i=>/^[.#]/.test(i)?document.querySelector(i):document.getElementById(i);
if(localStorage.getItem('mouns.tour4'))return;
const box=document.createElement('div');box.id='tour';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.hidden=true;
box.innerHTML='<div id="spot"></div><div id="tip"><p></p><div><button id="tskip"></button><div id="tnum" dir="ltr"></div><button id="tnext"></button></div></div>';
document.body.append(box);
let n=0,w;
function place(){if(box.hidden)return;const e=$(ids[n]);if(!e){end();return}const r=e.getBoundingClientRect(),p=$('spot').style,s=$('tip').style,up=r.top>innerHeight/2;
 p.left=r.left-4+'px';p.top=r.top-4+'px';p.width=r.width+8+'px';p.height=r.height+8+'px';
 s.top=up?'auto':r.bottom+20+'px';s.bottom=up?innerHeight-r.top+20+'px':'auto'}
function step(i){n=i;box.hidden=false;const e=$('tip');e.querySelector('p').textContent=w[3+i];
 $('tskip').textContent=w[0];$('tnext').textContent=w[i<ids.length-1?1:2];$('tnum').innerHTML=ids.map((_,k)=>`<i class="${k<=i?'on':''}"></i>`).join('');
 place();e.classList.remove('in');void e.offsetWidth;e.classList.add('in');$('tnext').focus()}
const end=()=>{box.hidden=true;localStorage.setItem('mouns.tour4','1')};
$('tskip').onclick=end;$('tnext').onclick=()=>n<ids.length-1?step(n+1):end();
addEventListener('resize',place);addEventListener('keydown',e=>e.key==='Escape'&&!box.hidden&&end());
// attend la fin de l'écran d'entrée et que l'accueil soit libre
const wait=setInterval(()=>{const s=$('splash');if(s&&!s.classList.contains('out'))return;
 if(document.querySelector('.sheet.open,.page.open,dialog[open]')||document.body.dataset.v!=='home'||!ids.every(i=>$(i)&&$(i).offsetWidth))return;
 clearInterval(wait);w=(T[((window.MOUNS&&MOUNS.UIL)||navigator.language).slice(0,2)]||T.en).split('|');setTimeout(()=>{if(document.body.dataset.v==='home')step(0)},500)},500);
})();
