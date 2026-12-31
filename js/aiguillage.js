// Aiguillage de MOUNS : comprend ce que veut la personne avant d'appeler l'IA
// (image, vidéo, appli, météo, actu, recherche web, calcul, ou simple discussion).
// Fonctions pures, sans accès à la page : vérifiées par tests/aiguillage.test.js.
const AIG=(()=>{
  // Texte simplifié : minuscules, sans accents (les fautes d'accent ne changent rien au sens).
  const net=t=>String(t||'').toLowerCase().replace(/[’`´]/g,"'").replace(/œ/g,'oe').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim();
  const HI="(?:(?:stp|svp|s'il te plait|s'il vous plait|please|mouns|hey|he|ok|et|alors|maintenant|bon|vas-?y|allez|salut|bonjour|bonsoir|coucou|yo|wesh|frr?|bro)[ ,!:.-]+)*";
  const P=HI+"(?:est[- ]ce que )?(?:(?:tu )?(?:peux|peut|pourrais|pourrait|veux bien|sais)(?:[- ]?(?:tu|vous))? |vous pouvez |j'aimerais (?:bien )?(?:que tu )?(?:avoir |voir )?|je (?:veux|veut|voudrais|voudrai)(?: bien)? (?:que tu )?(?:avoir |voir )?|j'ai besoin (?:d'|de |que tu )|il me faut )?(?:me |m'|nous )?";
  const VOULOIR="(?:j'aimerais (?:bien )?(?:avoir |voir )?|je (?:veux|veut|voudrais|voudrai)(?: bien)? (?:avoir |voir )?|j'ai besoin d'?e? ?|il me faut )";
  const V="(?:genere[rsz]?|gener|cree[rsz]?|creer|cre|dessine[rsz]?|fabrique[rsz]?|fais|fait|faire|fasses|refais|refait|refaire|montre[rsz]?|donne[rsz]?|envoie[rs]?|envoyer|trouve[rsz]?|cherche[rsz]?|invente[rsz]?|imagine[rsz]?)(?:[- ](?:moi|nous|lui|ca))?";
  // Entre le verbe et « image » : seulement des petits mots (sinon « une description de cette photo » dessinait une image).
  const MOTS="(?:(?:une?|des|l'|la|le|les|mon|ma|mes|cette|ces|deux|trois|quatre|\\d+|quelques|plusieurs|autres?|d'autres?|nouvelles?|nouveau|belles?|beaux?|jolie?s?|petite?s?|grande?s?|vraies?|courte?s?|super|magnifiques?|realistes?|droles?|mignonn?e?s?|stylee?s?|hd|4k|de)\\s*)*";
  const IMG="(?:images?|photos?|dessins?|illustrations?|portraits?|logos?|affiches?|fonds? d'ecran|wallpapers?|visuels?|avatars?|stickers?|bannieres?|miniatures?|posters?|flyers?|coloriages?)";
  const VID="(?:videos?|clips?|animations?|gifs?)";
  const re=(s,f)=>new RegExp(s,f||'');
  const R={
    img:re('^'+P+V+' '+MOTS+IMG+'\\b'),imgVeux:re('^'+HI+VOULOIR+MOTS+IMG+'\\b'),imgNu:re('^(?:une? |des |le |la )?(?:images?|dessins?|logos?|affiches?|illustrations?|fonds? d\'ecran) (?:d\'|de |du |des |pour |avec |qui )'),
    dessine:re('^'+P+'dessine[rsz]?\\b'),pasDessin:/\b(schema|tableau|graphique|diagramme|organigramme|plan (de|du)|courbe)\b/,
    ressemble:/\b(a quoi (ca |il |elle |ils |elles )?ressemblen?t?|montre[- ]moi (la tete|le visage))\b/,enImage:re('^'+P+V+'\\b.*\\ben (?:image|photo|dessin)s?$'),
    vid:re('^'+P+V+' '+MOTS+VID+'\\b'),vidVeux:re('^'+HI+VOULOIR+MOTS+VID+'\\b'),vidNu:/^(?:une? )?(?:(?:petite|courte) )?(?:video|clip) (?:d'|de |avec |sur )/,enVid:re('^'+P+V+'\\b.*\\ben (?:video|clip)\\b'),
    bouge:re('^'+P+"(?:genere[rsz]?|cree[rsz]?|cre|fais|fait|montre)(?:[- ](?:moi|nous))? (?:une?|des) .{0,60}?(?:qui (?:derape|drift|roule|vole|court|saute|danse|nage|explose|decolle|cabre|bouge|marche|tourne)|en (?:roue arriere|wheeling|drift|derapage|mouvement|train de))\\b"),
    autre:/\b(jeu|jeux|appli|application|site|code|script|histoire|poeme|liste|texte|idees?|titre|legende|description|resume|prompt|tuto|recette)\b/,
    app:re('^'+P+"(?:cree[rsz]?|creer|cre|fais|fait|faire|code[rsz]?|developpe[rsz]?|genere[rsz]?|programme[rsz]?|construis|fabrique[rsz]?|invente[rsz]?)(?:[- ](?:moi|nous))? (?:\\S+ ){0,3}?(?:appli|applis|application|mini[- ]?jeu|jeu|site|page web|landing page|outil|calculatrice|convertisseur|quiz interactif|widget|tableau de bord|dashboard|page html)\\b"),
    pasApp:/\b(jeux? (de mots?|de role|a boire)|avec (moi|nous)|idees?|description|nom|texte|avis|regles?)\b/,
    modif:/^(et |maintenant |mais |non |ok |oui |stp )*(ajoute|change|modifie|corrige|enleve|retire|mets|met|rends?|ameliore|remplace|agrandis|reduis|accelere|ralentis|fais (en sorte|que|le|la|les)|il faut|il manque|je (veux|voudrais) (que|aussi|plus|moins)|ca (marche|bug|fonctionne)|(le|la|les) \S+ (marche|bug|ne|est|sont)|plus |moins )/,
    ecrire:re('^'+P+"(?:ecris|ecrire|redige[rsz]?|tradui[st]|traduire|corrige[rsz]?|reformule[rsz]?|raconte[rsz]?|invente[rsz]?|explique[rsz]?|resume[rsz]? (?:ce|ca|cette|mon|ma|le texte|la discussion)|aide[- ]moi a (?:ecrire|rediger)|trouve[rsz]?[- ]moi (?:un |une |des )?(?:nom|surnom|titre|slogan|idee|rime|excuse|pretexte|blague|defi)|(?:fais|fait|donne)[- ]moi (?:une? |des |\\d+ )?(?:textes?|poemes?|lettres?|mails?|messages?|blagues?|histoires?|discours|sms|posts?|legendes?|idees?|exercices?|devinettes?|defis?|recettes?|phrases?))"),
    chercher:re('^'+P+"(?:cherche[rsz]?|recherche[rsz]?|verifie[rsz]?|renseigne[- ]toi|fais une recherche|trouve[rsz]?[- ]moi|look up|search)\\b|\\b(?:sur internet|sur google|sur le web|en ligne|look it up|search (?:the web|online))\\b"),
    toi:/\b(ton|ta|tes) (\w+ )?(prefere|favori|avis|opinion|reve|humeur|nom|age|createur|pays|ville|famille|copine|mere|pere|anniversaire|genre|type|style)\w*|\btu (aimes|preferes|penses|crois|reves|manges|dors|t'appelles|es qui|es quoi|es ou|viens d'ou|fais quoi|fou[st] quoi|as quel age|vas bien|m'aimes|choisirais|ferais quoi|voudrais)\b|\b(qui es[- ]tu|t'es qui|t'es ou|c'est qui ton|qui t'a (cree|fait)|et toi|t'en penses|tfk|tfq|quoi de neuf$|quoi de neuf \?)/,
    interro:/\?|\b(quoi|koi|quels?|quelles?|kel|combien|cb|quand|kan|qui (est|sont|a|va|joue|gagne)|c'est qui|comment|pourquoi|pk|est[- ]ce|dis[- ]moi|donne[- ]moi|trouve|cherche)\b|\bou (est|sont|se|trouver|acheter|manger|aller|dormir|sortir)\b/,
    recit:/^(j'|j |je |jsuis|chui|jai |on |nous |mon |ma |mes |il |elle |ils |elles |c'etait|c'est (bon|cool|nul|super|top|chaud|mort|pas|trop)|hier|ce matin|ce soir je|aujourd'hui (j|on)|la j|en fait|bah|ben|oui|non|ok|d'accord|merci|mdr|lol|ptdr|haha|trop |grave|franchement|wallah)/,
    science:/^(pourquoi|comment|c'est quoi|explique)/,
    meteo:/\b(meteo|quel temps|temps (qu'il|fait-il|va-t-il|prevu|demain)|previsions? meteo|va([- ]t[- ]il)? (pleuvoir|neiger|faire (beau|froid|chaud|moche|bon))|fera[- ]t[- ]il|(il|ca) fera (beau|froid|chaud|moche|bon|combien)|pleuvra|neigera|weather|forecast|wetter|que tiempo|clima|previsao|hava durumu|che tempo)\b|طقس|الجو|погод/,
    meteoQ:/\b((il|ca) (fait|fais) (beau|froid|chaud|moche|bon|combien|quoi)|pleut|pluie|neige|orages?|temperatures?|canicule|parapluie)\b/,quandM:/\b(demain|ce soir|ce week|week-?end|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|aujourd'hui|cette semaine)\b/,
    pasMeteo:/\b(four|cuisson|fievre|cuire|corps|blanche[- ]neige|eau du bain|moteur|processeur)\b/,
    actu:/\b(actualites?|actus?|infos? du jour|les infos|les news|news|derniere heure|a la une|que se passe[- ]t[- ]il (dans|en|au)|quoi de neuf (sur|dans|en|au|aux|chez|concernant)|nachrichten|noticias|notizie|haberler)\b|أخبار|новости/,
    url:/https?:\/\/[^\s<>"')]+|\bwww\.[^\s<>"')]+\.[a-z]{2,}[^\s<>"')]*/i,
    souv:/\b(tu te (souviens|rappelles?)|on (avait|a) (parle|discute)|la derniere fois|notre (ancienne |derniere )?(conversation|discussion)|je t'avais (dit|demande))\b/,retenir:/\b(souviens|rappelle)[- ]toi (que|de|bien)\b/
  };
  // Sujets dont la réponse change avec le temps ou le lieu : MOUNS vérifie sur le web.
  const FRAIS=[
    /\b(prix|tarifs?|coute|coutent|coutait|combien (coute|vaut|ca coute|ca vaut)|promos?|promotions?|soldes|code promo)\b/,
    /\b(president|premier ministre|ministre|maire|roi|reine|pape|pdg|ceo|patron|entraineur|selectionneur|champion|chancelier|directeur|ballon d'or|miss france)\b.*\b(qui|actuel|actuelle|maintenant|en ce moment|aujourd'hui)\b|\b(qui est|qui sont|c'est qui|nom d[ue])\b.*\b(president|premier ministre|ministre|maire|roi|reine|pape|pdg|ceo|patron|entraineur|selectionneur|champion|chancelier|directeur|ballon d'or|miss france)\b/,
    /\b(actuel|actuelle|actuels|actuelles|actuellement|en ce moment|a l'heure actuelle|en direct|recemment|dernier(e|s|es)? (film|album|version|modele|saison|episode|match|nouvelles?|infos?|titre|livre|smartphone|iphone|jeu|loi|sondage|mise a jour|sortie|son)|nouveautes?)\b/,
    /\b(scores?|resultats? (d'|du|de)|matchs?|classement|ligue (1|2|des champions)|champions league|coupe du monde|coupe de france|can 20|euro 20|psg|real madrid|barca|jeux olympiques|formule 1|ufc|qui (a|va) (gagne|remporte|battu|gagner))\b/,
    /\b(horaires?|heures? d'ouverture|(est|sont)[- ]?(il |elle |ils )?ouvert(e|s|es)?|ouvre|ferme a|ferme quand|adresse (de|du|d')|numero (de tel|de telephone|du|de la)|telephone (de|du|d'))\b/,
    /\b(restaurants?|restos?|pizzerias?|pharmacies?|hotels?|bars?|garages?|garagistes?|coiffeurs?|barbiers?|boulangeries?|medecins?|dentistes?|plombiers?|electriciens?|avocats?|plages?|musees?|parcs?|piscines?|cinemas?|salles? de (sport|boxe)|magasins?|boutiques?|supermarches?|campings?|creches?|mosquees?)\b.*\b(a|au|aux|pres|autour|vers|dans|proche|cote|ouverte?s?|pas chers?|de garde)\b/,
    /\bou (trouver|acheter|manger|dormir|sortir|regarder|louer|se trouve|aller)\b/,
    /\b(que|quoi) faire (a|ce|en|au|autour|pres|demain|aujourd)|\b(sorties?|evenements?|concerts?|festivals?|spectacles?|expos?|brocantes?|vide[- ]greniers?|feux? d'artifice|marches? de noel)\b.*\b(a|au|ce|cette|demain|aujourd'hui|pres|autour)\b/,
    /\b(trains?|tgv|ouigo|bus|metro|tram|vols?|trafic|bouchons|greves?)\b.*\b(pour|vers|entre|aujourd'hui|demain|ce)\b/,
    /\b(smic|rsa|apl|prime d'activite|allocations?|aah|livret a|bareme|plafond|cheque energie|minimum vieillesse|taux d'interet|impots?|urssaf)\b.*(\b(montant|combien|plafond|conditions?|taux|date|quand|touche|verse|augmente|droit)\b|\?)|\b(montant|combien|plafond|taux|quel droit)\b.*\b(smic|rsa|apl|prime d'activite|allocations?|aah|livret a|cheque energie|chomage|retraite)\b/,
    /\b(nouvelle loi|lois?|decret|reglementation|amende)\b.*(\b(actuel|nouvel|maintenant|en france|combien)\b|\?)/,
    /\b(quand (sort|sortira|est[- ]ce que sort|a lieu|joue)|date de sortie|sort quand|sortira quand|sortie (de|du|d'))\b/,
    /\b(bitcoin|btc|ethereum|crypto|bourse|cac 40|nasdaq|cours (de|du|d')|taux de change)\b/,
    /\b(elections?|sondages?|candidats?|second tour|gouvernement|remaniement)\b/,
    /\b(gta ?(6|vi)|ps6|switch 2|iphone ?(1[7-9]|2\d)|galaxy s2\d)\b/,
    /\b20(2[6-9]|3\d)\b/,
    /\bmeilleure?s? (telephones?|smartphones?|pc|ordinateurs?|tv|casques?|voitures?|assurances?|banques?|forfaits?|box|sites?|aspirateurs?|machines?|credits?)\b|\bquel(le)? (telephone|smartphone|pc|ordinateur|tv|voiture|assurance|banque|forfait|box) (acheter|choisir|prendre)\b|\bcomparatif\b|\bavis sur\b/,
    /\b(resume|resumer|de quoi (ca )?parle|c'est quoi l'histoire|comment (finit|se termine))\b.*\b(livre|roman|film|serie|manga|anime|bd)\b|\b(livre|roman|film|serie|manga|anime)\b.*\b(parle de|resume|raconte quoi|auteur|acteurs?|realisateur)\b/,
    /^(?:qui est|qui etait|c'est qui) (?!le plus|la plus|les plus|mon|ma|ton|ta|toi|moi|que|ce|cet|celui|celle|mouns|la meilleure|le meilleur)\S+/,
    /\b(how much (is|does|are)|price of|latest|current(ly)?|who won|who is the|opening hours|near me|release date|stock price|cuanto (cuesta|vale)|precio|quien (gano|es el presidente)|preis|was kostet|offnungszeiten|wer hat gewonnen|aktuell|prezzo|quanto (costa|custa)|chi ha vinto|preco|quem ganhou|fiyati?|ne kadar|kim kazandi)\b|سعر|كم ثمن|من فاز|مواعيد|نتيجة|цена|сколько стоит|кто выиграл/
  ];
  const appVers=x=>/\b20(2[6-9]|3\d)\b/.test(x)||/\b(actuel|actuelle|en ce moment|derniere loi|nouvelle loi)\b/.test(x);
  // Le mode du message : image, vidéo, appli ou discussion. avant = dernière réponse contenant une appli ?
  function mode(t,apresAppli){
    const x=net(t);if(!x)return'chat';
    const autre=R.autre.test(x);
    if(R.vid.test(x)||R.vidVeux.test(x)||(!autre&&(R.vidNu.test(x)||R.enVid.test(x)||(R.bouge.test(x)&&!re('\\b'+IMG+'\\b').test(x)))))return'video';
    if(R.img.test(x)||R.imgVeux.test(x)||R.imgNu.test(x)||R.enImage.test(x)||R.ressemble.test(x)||(R.dessine.test(x)&&!R.pasDessin.test(x)&&!autre))return'image';
    if(/^montre[- ]moi /.test(x)&&/^\s*montre[- ]moi\s+(?:l[ea']s?\s*)?[A-ZÀ-Ý]/.test(String(t)))return'image';
    if(R.app.test(x)&&!R.pasApp.test(x))return'app';
    if(apresAppli&&R.modif.test(x))return'app';
    return'chat';
  }
  // « et samedi ? », « et à Lyon ? », « je prends un parapluie ? » juste après la météo.
  const JOURS="(?:demain|apres[- ]demain|aujourd'hui|ce soir|ce (?:week[- ]?end|matin|midi)|cet? (?:aprem|apres[- ]midi)|cette (?:nuit|semaine)|la semaine prochaine|(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)(?: prochain)?)";
  const suiteMeteo=x=>x.length<70&&!R.actu.test(x)&&(re('^(?:et |ou |mais |sinon |ok |alors |bah )*(?:pour |a partir de )?'+JOURS+'(?: (?:soir|matin|aprem|apres[- ]midi))?\\b[ ?!.]*$').test(x)||/^(et|sinon|mais|ok) (a|au|en|sur|pour) [a-z' -]{2,40}\??$/.test(x)||/\b(parapluie|manteau|veste|pull|short|sandales|froid|chaud|frais|pluie|pleut|pleuvoir|soleil|vent|neige|orage|temperature|degres)\b/.test(x));
  // Ce qu'il faut chercher avant de répondre. apresMeteo = la réponse d'avant donnait la météo ?
  function besoin(t,apresMeteo){
    const x=net(t),b={};if(!x)return b;
    const u=R.url.exec(String(t));if(u)b.url=/^www/i.test(u[0])?'https://'+u[0]:u[0];
    const q=R.interro.test(x),recit=R.recit.test(x)&&!q;
    if(R.souv.test(x)&&!R.retenir.test(x))b.souv=1;
    if(!recit&&!R.science.test(x)&&!R.pasMeteo.test(x)&&(R.meteo.test(x)||(R.meteoQ.test(x)&&(/\?/.test(x)||R.quandM.test(x)))))b.meteo=1;
    else if(/^(va |est[- ]ce qu'il va )?.*\b(va pleuvoir|va neiger|va faire (beau|froid|chaud))\b/.test(x)&&!R.science.test(x))b.meteo=1;
    const cmd=R.chercher.test(x);
    if(!recit&&!R.toi.test(x)&&R.actu.test(x))b.actu=1;
    if(!b.meteo&&!b.url&&apresMeteo&&suiteMeteo(x)){b.meteo=1;delete b.actu}
    if(b.meteo&&apresMeteo&&!ville(t))b.suite=1;
    if(b.url||b.meteo)return b;
    if(cmd&&!R.ecrire.test(x))b.web=1;
    else if(!recit&&!R.toi.test(x)&&!R.retenir.test(x)&&(R.ecrire.test(x)?appVers(x):FRAIS.some(r=>r.test(x)))&&!/\bou (est|sont) (mon|ma|mes)\b/.test(x))b.web=1;
    if(b.actu&&!/\b(sur|de|du|des|concernant|about)\b/.test(x.replace(/infos? du jour|a la une|actualites? du jour/,'')))delete b.web;
    return b;
  }
  // Ville citée dans une question météo (« il fera beau demain à Avignon ? » → « Avignon »).
  function ville(t){
    const m=String(t).match(/(?:^|\s)(?:à|a|sur|pour|en|au|aux|vers|in|en|für|per)\s+((?:(?:la|le|les|saint|sainte|st|ste)[\s-])?[\p{L}][\p{L}'’-]+(?:[\s-](?:sur|sous|en|de|du|des|les|lès|la|le|d['’]|[A-ZÀ-Ý])[\p{L}'’-]*(?:\s[A-ZÀ-Ý][\p{L}'’-]+)?)*)/u);
    let v=m?m[1]:'';
    if(!v){const r=String(t).match(/m[ée]t[ée]o\s+(?:de\s+|du\s+|d['’])?([\p{L}][\p{L}'’ -]+)/iu);v=r?r[1]:''}
    v=v.replace(/\b(aujourd['’]hui|demain|apr[èe]s-demain|ce|cette|soir|matin|semaine|week-?end|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|maintenant|prochaine?|en direct|stp|svp|moi|chez|l['’]ext[ée]rieur|dehors)\b.*$/iu,'').trim();
    return/^(la|le|les|quel|quelle|mon|ma|partir|cause|pied|faire|propos|midi|minuit)$/i.test(v)?'':v;
  }
  // Calcul simple, juste à tous les coups et sans IA. Renvoie {expr,val} ou null.
  function calcul(t){
    let x=net(t).replace(/\u00a0|\u202f/g,' ').replace(new RegExp('^'+HI),'')
      .replace(/^(?:peux[- ]tu (?:me )?)?(?:calcule[rz]?|calcul|combien (?:font|fait|ca fait|vaut)|cb (?:font|fait)|ca fait combien|c'est combien|c'est quoi|quel est le resultat de|what is|how much is|cuanto es|was ist)\s*:?\s*/,'')
      .replace(/(?:ca fait combien|ca fait|egale?(?: a)?|=)\s*\??$/,'').replace(/[?!. ]+$/,'').trim();
    if(!/\d/.test(x)||/^\d{1,2}\/\d{1,2}(\/\d{2,4})?$/.test(x))return null; // une date n'est pas une division
    const dit=x;
    x=x.replace(/(\d)[ ](?=\d{3}(?:\D|$))/g,'$1').replace(/(\d),(\d)/g,'$1.$2').replace(/\s*(?:€|euros?|\$|dollars?)/g,'').replace(/pour ?cents?/g,'%')
      .replace(/racine (?:carree )?de (\d+(?:\.\d+)?)/g,'($1)^0.5').replace(/(\d+(?:\.\d+)?) au carre/g,'($1)^2').replace(/(\d+(?:\.\d+)?) au cube/g,'($1)^3')
      .replace(/multiplie par|fois|×|([\d) ])x(?=[\d( ])/g,'$1*').replace(/divise par|÷|:/g,'/').replace(/\bplus\b/g,'+').replace(/\bmoins\b|–|−/g,'-').replace(/\bpuissance\b/g,'^')
      .replace(/(\d+(?:\.\d+)?)\s*%\s*(?:de|d'|sur|of)\s*(\d+(?:\.\d+)?)/g,'($1/100*$2)').replace(/([\d.)]+)\s*([+-])\s*(\d+(?:\.\d+)?)\s*%/g,'($1*(1$2$3/100))').replace(/\s+/g,'');
    if(!/^[\d.+\-*/()^]+$/.test(x)||!/[+\-*/^]/.test(x.replace(/^[-+]/,''))||x.length>80)return null;
    // Petit calculateur (priorités et parenthèses), sans eval.
    let i=0;const s=x,bad=()=>{throw 0};
    const nb=()=>{if(s[i]==='('){i++;const v=add();if(s[i++]!==')')bad();return v}if(s[i]==='-'){i++;return-nb()}if(s[i]==='+'){i++;return nb()}const m=/^\d+(?:\.\d+)?/.exec(s.slice(i));if(!m)bad();i+=m[0].length;return+m[0]};
    const pow=()=>{const b=nb();if(s[i]==='^'){i++;return Math.pow(b,pow())}return b};
    const mul=()=>{let v=pow();while(s[i]==='*'||s[i]==='/'){const o=s[i++],w=pow();v=o==='*'?v*w:v/w}return v};
    const add=()=>{let v=mul();while(s[i]==='+'||s[i]==='-'){const o=s[i++],w=mul();v=o==='+'?v+w:v-w}return v};
    try{const v=add();if(i!==s.length||!isFinite(v))return null;return{expr:dit,val:Math.round(v*1e8)/1e8}}catch(e){return null}
  }
  // Langue du message quand elle est claire (les petits modèles répondaient en français à une question en anglais).
  const MOTS_L={French:"le la les des est que qui je tu c'est pas un une pour dans avec mon ma quoi comment moi et du au ça on j'ai suis",English:"the is are what how you my and to of in for do does can i'm it's please with this that who where when why much a an me i what's",Spanish:"el los las que qué cómo es está por para una con mi tu cuánto dónde hola gracias quiero eres un del",German:"der die das ist und ich du nicht wie was ein eine mit für wo wer kannst bitte mir den",Italian:"il che è come sono per una con mi ciao grazie quanto dove cosa voglio puoi un di",Portuguese:"o os que é como uma com meu você obrigado quanto onde quero está não um do",Turkish:"ve bir bu ne nasıl mi için çok merhaba teşekkür istiyorum var nerede kaç bana"};
  const MOTS_S=Object.fromEntries(Object.entries(MOTS_L).map(([k,v])=>[k,new Set(v.split(' '))]));
  function langue(t){
    const w=String(t||'').toLowerCase().replace(/[’`]/g,"'").match(/[\p{L}']+/gu)||[];if(w.length<2)return'';
    const n=Object.entries(MOTS_S).map(([k,s])=>[k,w.filter(x=>s.has(x)).length]).sort((a,b)=>b[1]-a[1]);
    return n[0][1]>=2&&n[0][1]>n[1][1]?n[0][0]:'';
  }
  return{net,mode,besoin,ville,calcul,langue};
})();
if(typeof module!=='undefined')module.exports=AIG;
