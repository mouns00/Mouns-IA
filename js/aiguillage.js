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
    toi:/\b(ton|ta|tes) (\w+ )?(prefere|favori|avis|opinion|reve|humeur|nom|age|createur|pays|ville|famille|copine|mere|pere|anniversaire|genre|type|style)\w*|\btu (aimes|preferes|penses|crois|reves|manges|dors|t'appelles|es qui|es quoi|es ou|viens d'ou|fais quoi|fou[st] quoi|as quel age|vas bien|m'aimes|choisirais|ferais quoi|voudrais)\b|\b(qui es[- ]tu|t'es qui|t'es ou|c'est qui ton|qui t'a (cree|fait)|et toi|t'en penses|(?:^|[^-])toi ?[?!.]*$|tfk|tfq|quoi de neuf$|quoi de neuf \?)/,
    interro:/\?|\b(quoi|koi|quels?|quelles?|kel|combien|cb|quand|kan|qui (est|sont|a|va|joue|gagne)|c'est qui|comment|pourquoi|pk|est[- ]ce|dis[- ]moi|donne[- ]moi|trouve|cherche)\b|\bou (est|sont|se|trouver|acheter|manger|aller|dormir|sortir)\b/,
    recit:/^(j'|j |je |jsuis|chui|jai |on |nous |mon |ma |mes |il |elle |ils |elles |c'etait|c'est (bon|cool|nul|super|top|chaud|mort|pas|trop)|hier|ce matin|ce soir je|aujourd'hui (j|on)|la j|en fait|bah|ben|oui|non|ok|d'accord|merci|mdr|lol|ptdr|haha|trop |grave|franchement|wallah)/,
    science:/^(pourquoi|comment|c'est quoi|explique)/,
    meteo:/\b(meteo|meto|(?:quel(?:le)?s?|kel) (?:temps?|tps|tan|tant|ten) (?:il |va |y |t'il )*(?:fai[ts]|fait-il|fera|ferra|faire|prevu|(?:pour )?(?:demain|aujourd'hui|cet?|cette|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)|a|au|en|sur|dehors)\b|(?:quel(?:le)?s?|kel) (?:temps?|tps|tan)(?= ?[?!.]*$)|temps (qu'il|fait-il|va-t-il|prevu|demain)|previsions? meteo|va([- ]t[- ]il)? (pleuvoir|neiger|faire (beau|froid|chaud|moche|bon))|fera[- ]t[- ]il|(il|ca) fera (beau|froid|chaud|moche|bon|combien)|pleuvra|neigera|weather|forecast|wetter|que tiempo|clima|previsao|hava durumu|che tempo)\b|طقس|الجو|погод/,
    meteoQ:/\b((il|ca) (fait|fais) (beau|froid|chaud|moche|bon|combien|quoi)|pleut|pluie|neige|orages?|temperatures?|canicule|parapluie)\b/,quandM:/\b(demain|ce soir|ce week|week-?end|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|aujourd'hui|cette semaine)\b/,
    pasMeteo:/\b(four|cuisson|fievre|cuire|corps|blanche[- ]neige|eau du bain|moteur|processeur)\b/,
    actu:/\b(actualites?|actus?|infos? du jour|les infos|les news|news|derniere heure|a la une|que se passe[- ]t[- ]il (dans|en|au)|quoi de neuf (sur|dans|en|au|aux|chez|concernant)|nachrichten|noticias|notizie|haberler)\b|أخبار|новости/,
    url:/https?:\/\/[^\s<>"')]+|\bwww\.[^\s<>"')]+\.[a-z]{2,}[^\s<>"')]*/i,
    // Papiers, droits, logement, travail, famille, impôts… : MOUNS lit la fiche officielle de service-public.gouv.fr (en France).
    demarche:/\b(permis|passeports?|cart(?:e|es)? (?:nationale )?(?:d ?'? ?)?identit\w*|cni|cartes? grises?|immatriculation|carte vitale|actes? de (?:naissance|mariage|deces)|livrets? de famille|casier judiciaire|(?:titres?|cartes?) de sejour|nationalite|naturalisation|visas?|procuration|listes? electorales?|recensement|rsa|apl|aah|aspa|caf|cpam|secu|securite sociale|ameli|css|primes? d'activite|allocations?|chomage|france travail|pole emploi|smic|conges? (?:payes?|maternite|paternite|parental|sans solde)|mes conges|jours? de conges?|arrets? (?:maladie|de travail)|accident du travail|licencie\w*|demission\w*|rupture conventionnelle|preavis|prud'?hommes?|cdd|cdi|interim|periode d'essai|heures? sup\w*|(?:fiche|bulletin) de paie|retraite|pension|mutuelle|impots?|taxes?|urssaf|declarations?|bail|loyers?|locataires?|proprietaires?|proprio|caution|depot de garantie|etat des lieux|logement social|hlm|expulsion|tapage|amendes?|contraventions?|pv|points? (?:de|sur) (?:mon|le|son)? ?permis|fourriere|controle technique|assurances?|se marier|mariage|pacs\w*|divorc\w+|garde alternee|succession|heritage|testament|donation|obseques|enterrement|tutelle|curatelle|plainte|main courante|aide juridictionnelle|huissier|surendettement|retractation|garantie (?:legale|de conformite)|escroquerie|harcelement|usurpation|bourses? (?:etudiante?s?|du crous|scolaires?|de lycee|de college)|crous|mdph|demenag\w+|changer d'adresse|changement d'adresse|autorisation de sortie|resili\w*|(?:patron|employeur|ma boite|chef)(?=.* (?:pas|plus|refuse)\b)|colis(?=.* (?:pas|jamais|retard|perdu|vole)\b)|inscri\w+(?=.* (?:ecole|maternelle|college|lycee|creche)\b))\b/,
    pasDemarche:/\b(blague|histoire|poeme|chanson|jeu|quiz|imagine|image|dessin|rap|reve|film|serie|livre|minecraft|roblox|gta|fortnite)\b/,souci:/\b(perdu|vole|abime|casse|expire|perime|egare)\w*\b|\b(rend|rembourse|paye?|paie|verse)\w* (toujours |encore )?(pas|plus|jamais)\b|\brefuse\b|\bveut (pas|plus)\b|\b(pas|jamais|toujours pas) (arrive|recu|livre)\b/,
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
    /\b((?:renew|replace|lost) .*(?:passport|licen[cs]e|id card|permit|visa)|driving licen[cs]e|residence permit|unemployment benefits?|tax return|how much (is|does|are)|price of|latest|current(ly)?|who won|who is the|opening hours|near me|release date|stock price|cuanto (cuesta|vale)|precio|quien (gano|es el presidente)|preis|was kostet|offnungszeiten|wer hat gewonnen|aktuell|prezzo|quanto (costa|custa)|chi ha vinto|preco|quem ganhou|fiyati?|ne kadar|kim kazandi)\b|سعر|كم ثمن|من فاز|جواز السفر|بطاقة التعريف|رخصة (السياقة|القيادة)|بطاقة الإقامة|مواعيد|نتيجة|цена|сколько стоит|кто выиграл/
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
    if(!cmd&&x.length<350&&!R.toi.test(x)&&!R.retenir.test(x)&&!R.ecrire.test(x)&&!R.pasDemarche.test(x)&&R.demarche.test(x)&&(!recit||R.souci.test(x))&&(q||R.souci.test(x)||x.length<60))b.fiche=1;
    if(b.actu&&!/\b(sur|de|du|des|concernant|about)\b/.test(x.replace(/infos? du jour|a la une|actualites? du jour/,'')))delete b.web;
    return b;
  }
  // Ville citée dans une question météo (« il fera beau demain à Avignon ? » → « Avignon »).
  function ville(t){
    const m=String(t).match(/(?:^|\s)(?:à|a|sur|pour|en|au|aux|vers|in|en|für|per)\s+((?:(?:[Ll]a|[Ll]e|[Ll]es|[Ss]aint|[Ss]ainte|[Ss]t|[Ss]te|[Ss]ait)[\s-])?[\p{L}][\p{L}'’-]+(?:[\s-](?:(?:sur|sous|en|de|du|des|les|lès|lez|la|le)(?![\p{L}])(?:[\s-][\p{L}'’]+)?|d['’][\p{L}]+|[A-ZÀ-Ý][\p{L}'’-]*))*)/u);
    let v=m?m[1]:'';
    if(!v){const r=String(t).match(/m[ée]t[ée]o\s+(?:de\s+|du\s+|d['’])?([\p{L}][\p{L}'’ -]+)/iu);v=r?r[1]:''}
    v=v.replace(/\b(aujourd['’]hui|demain|apr[èe]s-demain|ce|cette|soir|matin|semaine|week-?end|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|maintenant|prochaine?|en direct|stp|svp|moi|chez|l['’]ext[ée]rieur|dehors|depuis|avec|et|mais)(?![\p{L}]).*$/iu,'').trim().replace(/(\s+(sur|sous|en|de|du|des|les|lès|lez|la|le))+$/iu,'');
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
  // --- Fiches officielles (js/fiches.json : numéro → titre) : les 8 plus proches de la question, sans IA ---
  // Les mots de tous les jours et ceux de l'administration deviennent le même mot (« perdu » = « perte », « proprio » = « propriétaire »).
  const SYN=[
   [/\b(?:combien|prix|coute?)\b[^§]*?\btimbres?(?: fisca(?:l|ux))?\b/g,' cout '],
   [/\b(?:carte|cart) (?:nationale )?(?:d'? ?)?ident\w*|\bcni\b/g,' carteid '],[/\bcertificat d'immatriculation|\bcart?e? gri[sz]e?s?\b|\bimmatricul\w*/g,' cartegrise '],
   [/\bpermis de (construire|louer|chasser|chasse|demolir|amenager|vegetaliser)\b/g,' permisde$1 '],[/\bpermis(?: de conduire)?\b/g,' permis '],
   [/\brevenu de solidarite active\b/g,' rsa '],[/\bsmic (?:\(|horaire|net|brut|mensuel)?|\bsalaire minimum(?: interprofessionnel de croissance)?\b/g,' smic '],[/\baides? (?:personnalisees? |personnelles? )?au logement\b|\bapl\b/g,' apl '],[/\ballocations? (?:aux )?adultes? handicapes?\b|\baah\b/g,' aah '],
   [/\bprimes? d'activite\b/g,' primeactivite '],[/\bpole emploi\b|\bfrance travail\b|\bchom\w+|\ballocation d'aide au retour a l'emploi\b/g,' chomage '],
   [/\bconges? pay\w+|\bmes conges\b|\bjours? de conges?\b/g,' congespayes '],[/\barret (?:de |du )?(?:maladie|travail)\b|\ben arret\b/g,' arretmaladie '],[/\bindemnites? journalieres?\b/g,' ij '],
   [/\bdepot de garantie\b|\b(?:ma|la|une|de|sa) caution\b/g,' depotgarantie '],[/\bproprio\b|\bbailleurs?\b|\bproprietaires?\b/g,' proprietaire '],[/\bappart\w*|\bappartements?\b/g,' logement '],
   [/\bpremiere (?:demande|fois)\b/g,' premieredemande '],[/\bperdu\w*|\bpertes?\b|\begare\w*/g,' perte '],[/\bvol(?:e|ee|es|ees|er|s)?\b/g,' vol '],[/\babime\w*|\bdeterior\w*|\bcasse\w*|\bdechire\w*/g,' abime '],
   [/\brenouvel\w*|\brefai\w*|\bexpire\w*|\bperime\w*/g,' renouv '],[/\bvend\w*|\bventes?\b|\bceder\b|\bcession\b/g,' vente '],[/\bachete\w*|\bachats?\b/g,' achat '],
   [/\bvoitures?\b|\bvehicules?\b|\bautomobiles?\b|\bbagnoles?\b/g,' vehicule '],[/\bmari(?:er|age|ages|e|es|ee|ees)\b/g,' mariage '],[/\bpacs\w*/g,' pacs '],[/\bdivorc\w*/g,' divorce '],
   [/\bherit\w*|\bsuccessions?\b/g,' succession '],[/\bdeces\b|\bdeced\w*|\bmort\w*\b|\bmourir\b/g,' deces '],[/\benterre\w*|\bobseques\b|\bfunera\w*/g,' obseques '],
   [/\bpv\b|\bcontraventions?\b|\bamendes?\b|\bproces[- ]verb\w*/g,' amende '],[/\bdemission\w*/g,' demission '],[/\blicenci\w*|\bvire(?:e|r)?\b/g,' licenciement '],[/\bheures? sup\w*/g,' heuressup '],
   [/\bvot(?:e|er|es|ation)\b|\belect\w*/g,' vote '],[/\bdemenag\w*/g,' demenagement '],[/\bchang\w* (?:d'|mon |ma |son |l'|de |d )?adresse\b|\bnouvelle adresse\b|\bchanger l'adresse\b/g,' adresse changement '],
   [/\bnounou\w*|\bassistante? maternelle\b/g,' nounou '],[/\bbruits?\b|\btapage\b|\bnuisances? sonores?\b/g,' bruit '],[/\bvoisin\w*/g,' voisin '],[/\bmutuelles?\b|\bcomplementaires? sante\b/g,' mutuelle '],[/\bcmu\S*|\bcss\b|\bc2s\b/g,' mutuelle solidaire '],
   [/\benfants?\b|\bfils\b|\bfilles?\b|\bbebes?\b|\bmineure?s?\b|\bados?\b/g,' enfant '],[/\barnaqu\w*|\bescroqu\w*/g,' arnaque '],[/\bretract\w*/g,' retractation '],[/\bdettes?\b|\b(?:sur)?endett\w*/g,' surendettement '],
   [/\bnaturalis\w*|\bnationalites?\b/g,' nationalite '],[/\bimpots?\b|\bfisc\b/g,' impot '],[/\bdeclar\w* (?:de |mes |ses |des |d'|l'|aux? )?(?:revenus?|impots?)\b/g,' declaration revenus '],[/\bloyers? impaye\w*|\bpaye? (?:plus |pas )*(?:son |mon |le )?loyer\b/g,' loyer impaye '],
   [/\betudi\w*|\bcrous\b|\ba la fac\b/g,' etudiant '],[/\bbourses?\b/g,' bourse '],[/\bmoto\w*|\bscooters?\b/g,' moto vehicule '],[/\bcontester\b|\bcontestation\b|\brecours\b/g,' contester '],[/\bannul\w*/g,' annulation '],[/\bresili\w*/g,' resiliation '],
   [/\bpart\w* a la retraite\b/g,' retraite depart age '],[/\bquit\w* (?:mon |son |un |l'|le )?(?:logement|location|bail)\b|\brendre (?:mon |son |l'|le )logement\b|\bpreavis (?:de |d'un |pour (?:mon |un |le )?)?(?:logement|location|bail|depart)\b/g,' preavis conge locataire '],
   [/\ba l'amiable\b|\bamiable\b/g,' consentement mutuel '],[/\bmord\w*|\bmorsures?\b/g,' morsure '],[/\bpercevoir\b/g,' '],[/\bcombien (?:ca )?cout\w*|\bquel (?:est le )?(?:prix|cout|tarif)\b|\bcoute\w*|\bcout\b/g,' cout '],[/\bcarte vitale\b/g,' cartevitale '],[/\bforfaits?\b|\bbox\b/g,' telephone internet '],[/\bcolis\b/g,' achat distance livraison '],[/\bcartes? bancaires?\b|\bcarte bleue\b|\bcb\b/g,' cartebancaire '],[/\bactes? de naissance\b|\bextrait de naissance\b/g,' actenaissance '],[/\btitres? de sejour\b|\bcartes? de sejour\b/g,' titresejour ']
  ];
  const VIDE=new Set("comment comme fait faire fais quoi quel quelle quels quelles combien est sont etre avoir ai as a ont j je tu il elle on nous vous ils mon ma mes ton ta tes son sa ses notre votre leur le la les l un une des du de d au aux en et ou ou pour par sur sous avec sans dans que qui quand dois doit devoir faut peut peux pouvoir pourrait cas si se s y ce c cet cette ces n ne pas plus m me moi t te toi suis demande demander obtenir france francais francaise il-y-a cherche veux voudrais aide aider stp svp mouns merci bonjour salut marche ca cela qu apres avant pendant entre vers chez lors tout tous toute toutes besoin droit droits savoir dit dire va vont aller jour jours mois an ans temps nouveau nouvelle comprendre explique expliquer papier papiers document documents fournir fournit prive secteur salarie regles regle quelles-sont demarche demarches difference differences condition conditions montant duree durees touche toucher recevoir recois cas mise deux trois encore actuel bien mal vraiment marcher fonctionne avoir".split(' '));
  const racine=w=>w.length>5?w.replace(/(?:ements?|ations?|iques?|euses?|eurs?|ives?|ifs?|ees?|es|er|ez|e|s|x)$/,''):w.replace(/s$/,'');
  const cles=t=>clesTous([t])[0];
  // Plusieurs textes d'un coup (« § » entre deux) : bien plus rapide qu'un par un sur un téléphone.
  const clesTous=l=>{let x=' '+net(l.map(t=>String(t).replace(/§/g,' ')).join(' § '))+' ';for(const[r,v]of SYN)x=x.replace(r,v).replace(/ {2,}/g,' ');return x.split('§').map(y=>[...new Set(y.split(/[^a-z0-9]+/).filter(w=>w.length>1&&!VIDE.has(w)).map(racine))])};
  // Les fiches qui concernent le plus de monde passent devant les cas particuliers.
  const PRINCIPALES=new Set('F19778 F12006 F12242 F2882 F2300 F38881 F2883 F2839 F2258 F303 F3053 F14043 F21552 F21091 F21089 F14929 F1341 F358 F59 F1214 F1311 F920 F10567 F930 F1618 F1199 F961 F16507 F1435 F18509 F2213 F10007 F12214 F134 F1367 F1604 F13213 F2265 F3156 F2280 F1643 F2391 F19030 F31269 F1168 F612 F1249 F1427 F1420 F265 F870 F1359 F2120 F770 F885 F1707 F2878 F1050 F1520 F10485 F11094 F2659 F19083 F10027 F13104 F1986 F171'.split(' '));
  let IDX=null;
  function fiches(t,liste,n=8){
    if(!IDX||IDX.liste!==liste){const df={},E=Object.entries(liste),M=clesTous(E.map(e=>e[1])),T=E.map(([id,titre],i)=>{const m=M[i];for(const w of m)df[w]=(df[w]||0)+1;return{id,titre,m,x:net(titre)}});IDX={liste,T,poids:w=>df[w]?Math.log(T.length/df[w]):0}}
    const{T,poids}=IDX,m=cles(t).filter(poids),x=net(t),S=new Set(m),nq=Math.sqrt(m.reduce((a,w)=>a+poids(w)**2,0));if(!nq)return[];
    const pub=/fonction publi|fonctionnaire|agent|enseignant|hospitalier/.test(x),part=/association|entreprise|employeur|benevole|etranger|ukrain|outre-mer|handicap|collectif|militaire/;
    return T.map(f=>{
      let c=0,nf=0;for(const w of f.m){const i=poids(w)**2;nf+=i;if(S.has(w))c+=i}
      let s=c/Math.sqrt(nf)/nq;if(!s)return null;
      if(!pub&&/agents? publics?|fonction publique|fonctionnaire|hospitalier|enseignant/.test(f.x))s*=.5;
      if(!S.has('enfant')&&f.m.includes('enfant'))s*=.6;
      if(part.test(f.x)&&!part.test(x))s*=.75;
      if(/\?/.test(f.titre))s*=.88; // la fiche générale avant la question précise
      if(PRINCIPALES.has(f.id))s*=1.3;
      return[f.id,f.titre,s,PRINCIPALES.has(f.id)];
    }).filter(Boolean).sort((a,b)=>b[2]-a[2]).slice(0,n);
  }
  // Page longue : le début, puis les passages qui parlent de la question (sans les lignes répétées ni les boutons du site).
  const BOUTON=/^(tout deplier|quelle est votre situation \?|veuillez patienter.*|acceder aux informations generales.*|repondez aux questions successives.*|a savoir|a noter|attention|ou s'adresser \?|rappel|exemple)$/;
  const VEUT=[[/\b(combien|montant|prix|coute?|tarif|touche|gagne|payer?|gratuit|amende|frais)\b/,/€|gratuit|%/],[/\b(temps|delais?|duree|quand|jusqu|date|longtemps|preavis|valable|rend|rembourse)\w*\b/,/\d+ (jours?|mois|semaines?|ans?|heures?)|delai/],[/\b(papiers?|documents?|pieces?|justificatifs?|dossier|faut|fournir|comment)\b/,/document|justificatif|cerfa|formulaire|en ligne|teleservice/],[/\b(droit|conditions?|qui peut|eligible|age)\b/,/condition|age d|au moins|vous pouvez/],[/\b(contester|recours|refuse|pas|plus)\b/,/contest|recours|tribunal|mise en demeure|conciliat|saisir/]];
  function utile(page,question,max=7500){
    const vu=new Set(),L=String(page).split('\n').map(l=>l.trim()).filter(l=>{if(!l||BOUTON.test(net(l))||(l.length>25&&vu.has(l)))return false;vu.add(l);return true});
    // Deux onglets « En France » et « À l'étranger » : le second ne sert que si la question en parle.
    const q=net(question),fr=L.indexOf('En France');
    if(fr>=0&&!/etranger|consulat|ambassade|expatri/.test(q))for(let i=L.length-1;i>fr+2;i--)if(/^À l['’]étranger$/.test(L[i])){L.length=i;break}
    if(L.join('\n').length<=max)return L.join('\n');
    const B=[];let b='';for(const l of L){b+=l+'\n';if(b.length>500){B.push(b);b=''}}if(b)B.push(b);
    const m=cles(question),K=clesTous(B).map(z=>new Set(z)),veut=VEUT.filter(v=>v[0].test(q)),df=w=>K.filter(k=>k.has(w)).length;
    const p=m.map(w=>{const n=df(w);return n?Math.log(1+B.length/n):0}),brut=B.map((z,i)=>m.reduce((s,w,k)=>s+(K[i].has(w)?p[k]:0),0)+veut.filter(v=>v[1].test(net(z))).length*1.5);
    // Un passage compte aussi pour celui d'après (le titre, puis la réponse) ; à égalité, le début de la page d'abord.
    const note=brut.map((s,i)=>i<2?1e3-i:s+(brut[i-1]||0)*.4-i*.01),garde=new Set();let n=0;
    for(const i of note.map((s,i)=>i).sort((a,b)=>note[b]-note[a])){if(n+B[i].length>max)continue;garde.add(i);n+=B[i].length}
    let out='',av=-1;for(const i of[...garde].sort((a,b)=>a-b)){out+=(av>=0&&i>av+1?'[…]\n':'')+B[i];av=i}
    return out.trim();
  }
  // « et ça coûte combien ? », « je peux le faire en ligne ? » juste après une fiche officielle : on parle toujours de la même démarche.
  const suiteFiche=t=>{const x=net(t);return x.length<110&&!R.toi.test(x)&&!R.pasDemarche.test(x)&&!R.recit.test(x.replace(/^(et|mais|ok|sinon|alors|du coup) /,'').replace(/^(je|on|il|elle|c'est) (peux|peut|dois|doit|faut|fais|fait|paye|risque|obligatoire|gratuit)\b.*\?$/,''))&&/\b(combien|coute|prix|tarif|gratuit|payer|temps|delais?|long|longtemps|papiers?|documents?|pieces?|justificatifs?|photos?|timbre|en ligne|internet|mairie|rendez[- ]?vous|rdv|obligatoire|obligatoirement|valable|valide|numero|lien|site|adresse|ou (aller|je|on|faut|ca)|quand|a l'etranger|si (je|j'|il|elle|on|c'est)|sans|avant|apres|comment (faire|je|on|ca))\b/.test(x)};
  return{net,mode,besoin,ville,calcul,langue,fiches,suiteFiche,utile};
})();
if(typeof module!=='undefined')module.exports=AIG;
