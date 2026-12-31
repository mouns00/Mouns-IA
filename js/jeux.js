// Jeux entre amis : « Tu préfères », quiz, action ou vérité. Une ligne = français, puis anglais.
// L'ordre compte : le numéro de la ligne voyage dans le message. On ajoute toujours à la fin.
const JEUX={
pref:`Voler|Être invisible|Fly|Be invisible
La mer|La montagne|The sea|The mountains
Remonter le temps|Voir le futur|Visit the past|See the future
Plus de téléphone pendant un an|Plus de télé pendant un an|No phone for a year|No TV for a year
Être très riche|Être très célèbre|Be very rich|Be very famous
Pizza à vie|Tacos à vie|Pizza forever|Tacos forever
Parler toutes les langues|Parler aux animaux|Speak every language|Talk to animals
Vivre sans musique|Vivre sans films|Live without music|Live without movies
Toujours en avance|Toujours en retard|Always early|Always late
L’été toute l’année|L’hiver toute l’année|Summer all year|Winter all year
Lire dans les pensées|Arrêter le temps|Read minds|Stop time
Vivre en ville|Vivre à la campagne|Live in the city|Live in the countryside
Sucré|Salé|Sweet|Savoury
Un chat|Un chien|A cat|A dog
Te lever très tôt|Te coucher très tard|Get up very early|Go to bed very late
Rencontrer ton héros|Rencontrer tes ancêtres|Meet your hero|Meet your ancestors
Plus jamais de chocolat|Plus jamais de fromage|No more chocolate, ever|No more cheese, ever
Aller dans l’espace|Explorer le fond des mers|Go to space|Explore the deep sea
Un chauffeur privé|Un cuisinier privé|A private driver|A private chef
Toujours dire la vérité|Toujours mentir|Always tell the truth|Always lie
Perdre ton téléphone|Perdre tes clés|Lose your phone|Lose your keys
Un canard grand comme un cheval|Cent chevaux petits comme des canards|One horse-sized duck|A hundred duck-sized horses
Revivre ton enfance|Voir ta vieillesse|Relive your childhood|See yourself old
Vivre 200 ans|Vivre deux vies de 80 ans|Live 200 years|Live two 80-year lives
Avoir toujours trop chaud|Avoir toujours trop froid|Always be too hot|Always be too cold
Chanter tout ce que tu dis|Danser dès que tu marches|Sing everything you say|Dance whenever you walk`,
quiz:`Quelle est la capitale de l’Australie ?|Sydney|Canberra|Melbourne|1|What is the capital of Australia?|Sydney|Canberra|Melbourne
Combien de côtés a un hexagone ?|5|6|8|1|How many sides has a hexagon?|5|6|8
Quelle planète est la plus proche du Soleil ?|Mercure|Vénus|Mars|0|Which planet is closest to the Sun?|Mercury|Venus|Mars
Quel est le plus grand océan ?|Atlantique|Indien|Pacifique|2|What is the largest ocean?|Atlantic|Indian|Pacific
En quelle année l’Algérie est devenue indépendante ?|1954|1962|1970|1|In which year did Algeria become independent?|1954|1962|1970
Quel animal est le fennec ?|Un renard|Un chat|Un chien|0|What kind of animal is a fennec?|A fox|A cat|A dog
Combien de joueurs par équipe au football ?|9|10|11|2|How many players in a football (soccer) team?|9|10|11
Quelle est la capitale du Canada ?|Toronto|Ottawa|Montréal|1|What is the capital of Canada?|Toronto|Ottawa|Montreal
Quel gaz les plantes absorbent-elles ?|Oxygène|Azote|Dioxyde de carbone|2|Which gas do plants absorb?|Oxygen|Nitrogen|Carbon dioxide
Qui a peint la Joconde ?|Léonard de Vinci|Picasso|Van Gogh|0|Who painted the Mona Lisa?|Leonardo da Vinci|Picasso|Van Gogh
Combien de minutes dans une journée ?|1240|1440|1640|1|How many minutes in a day?|1240|1440|1640
Quel est le plus long os du corps ?|Le tibia|L’humérus|Le fémur|2|What is the longest bone in the body?|Tibia|Humerus|Femur
Combien de cœurs a une pieuvre ?|1|2|3|2|How many hearts does an octopus have?|1|2|3
Quel pays a la forme d’une botte ?|La Grèce|L’Italie|L’Espagne|1|Which country is shaped like a boot?|Greece|Italy|Spain
Combien de cordes a une guitare classique ?|4|5|6|2|How many strings has a classical guitar?|4|5|6
Quelle est la monnaie du Japon ?|Le yuan|Le won|Le yen|2|What is the currency of Japan?|Yuan|Won|Yen
Quel est l’animal terrestre le plus rapide ?|Le lion|Le guépard|L’antilope|1|What is the fastest land animal?|Lion|Cheetah|Antelope
Quelle planète est surnommée la planète rouge ?|Mars|Jupiter|Vénus|0|Which planet is called the red planet?|Mars|Jupiter|Venus
Quel est le plus grand animal du monde ?|L’éléphant|La baleine bleue|La girafe|1|What is the largest animal in the world?|Elephant|Blue whale|Giraffe
En quelle année l’homme a-t-il marché sur la Lune ?|1959|1969|1979|1|In which year did humans first walk on the Moon?|1959|1969|1979
Quelle est la capitale du Maroc ?|Casablanca|Marrakech|Rabat|2|What is the capital of Morocco?|Casablanca|Marrakesh|Rabat
Combien de dents a un adulte, dents de sagesse comprises ?|28|30|32|2|How many teeth has an adult, wisdom teeth included?|28|30|32
De quoi est fait un diamant ?|De fer|De carbone|De verre|1|What is a diamond made of?|Iron|Carbon|Glass
Quelle est la plus haute montagne du monde ?|Le K2|Le mont Blanc|L’Everest|2|What is the highest mountain in the world?|K2|Mont Blanc|Everest
Dans quel pays se trouve le Machu Picchu ?|Le Pérou|Le Mexique|Le Chili|0|In which country is Machu Picchu?|Peru|Mexico|Chile
Combien de secondes dans une heure ?|3 600|6 000|360|0|How many seconds in an hour?|3,600|6,000|360
Quelle langue compte le plus de locuteurs natifs ?|L’anglais|Le mandarin|L’espagnol|1|Which language has the most native speakers?|English|Mandarin|Spanish
Quel est le symbole chimique de l’or ?|Or|Au|Ag|1|What is the chemical symbol for gold?|Go|Au|Ag
Quel sport joue-t-on à Roland-Garros ?|Le tennis|Le golf|Le judo|0|Which sport is played at Roland-Garros?|Tennis|Golf|Judo
Combien d’anneaux sur le drapeau olympique ?|4|5|6|1|How many rings on the Olympic flag?|4|5|6
Quelle est la capitale de la Turquie ?|Istanbul|Ankara|Izmir|1|What is the capital of Turkey?|Istanbul|Ankara|Izmir
Quel est le plus petit pays du monde ?|Monaco|Le Vatican|Malte|1|What is the smallest country in the world?|Monaco|Vatican City|Malta
Quelle mer sépare l’Europe de l’Afrique ?|La mer Noire|La Méditerranée|La mer du Nord|1|Which sea separates Europe from Africa?|Black Sea|Mediterranean Sea|North Sea
Combien de joueurs par équipe sur un terrain de basket ?|5|6|7|0|How many players per team on a basketball court?|5|6|7
Qui a écrit « Les Misérables » ?|Victor Hugo|Émile Zola|Molière|0|Who wrote “Les Misérables”?|Victor Hugo|Émile Zola|Molière
Quel gaz fait s’envoler les ballons de fête ?|L’hélium|L’oxygène|Le gaz carbonique|0|Which gas makes party balloons float?|Helium|Oxygen|Carbon dioxide
Quelle est la vitesse de la lumière, environ ?|300 km/s|3 000 km/s|300 000 km/s|2|How fast is light, roughly?|300 km/s|3,000 km/s|300,000 km/s
Combien de pattes a une araignée ?|6|8|10|1|How many legs has a spider?|6|8|10
Quel est le plus grand désert chaud du monde ?|Le Sahara|Le Gobi|Le Kalahari|0|What is the largest hot desert in the world?|Sahara|Gobi|Kalahari
Quelle ville est surnommée « la Grosse Pomme » ?|Los Angeles|Chicago|New York|2|Which city is nicknamed “the Big Apple”?|Los Angeles|Chicago|New York
Combien de cases a un échiquier ?|49|64|81|1|How many squares on a chessboard?|49|64|81
Quel métal est liquide à température ambiante ?|Le mercure|Le plomb|L’étain|0|Which metal is liquid at room temperature?|Mercury|Lead|Tin
Où se trouve le plus petit os du corps ?|Dans l’oreille|Dans le nez|Dans le pied|0|Where is the smallest bone in the body?|In the ear|In the nose|In the foot
Dans quel pays est né le raï ?|L’Algérie|Le Liban|L’Égypte|0|In which country was raï music born?|Algeria|Lebanon|Egypt
Quel oiseau ne vole pas ?|Le canard|L’autruche|Le flamant rose|1|Which bird cannot fly?|Duck|Ostrich|Flamingo
Combien de jours dans une année bissextile ?|364|365|366|2|How many days in a leap year?|364|365|366`,
vl:`Vérité : ta plus grosse honte ?|Truth: your most embarrassing moment?
Action : envoie ta dernière photo 📸|Dare: send your latest photo 📸
Vérité : qui ici te fait le plus rire ?|Truth: who here makes you laugh the most?
Action : chante 10 secondes en vocal 🎤|Dare: sing for 10 seconds in a voice note 🎤
Vérité : ton rêve le plus fou ?|Truth: your wildest dream?
Action : parle avec un accent dans ton prochain vocal|Dare: use an accent in your next voice note
Vérité : ton dernier petit mensonge ?|Truth: your last little lie?
Action : imite quelqu’un d’ici en vocal|Dare: imitate someone here in a voice note
Vérité : la chanson que tu as honte d’aimer ?|Truth: the song you’re ashamed to love?
Action : écris un compliment à chaque personne ici|Dare: write a compliment to everyone here
Vérité : ton plat le plus raté ?|Truth: your worst cooking fail?
Action : raconte une blague, même nulle|Dare: tell a joke, even a bad one
Vérité : ton plus beau souvenir ?|Truth: your best memory?
Action : envoie la dixième photo de ta galerie|Dare: send the tenth photo in your gallery
Vérité : qui ici garderait le mieux un secret ?|Truth: who here would keep a secret best?
Action : réponds seulement en emojis pendant 5 minutes|Dare: reply only with emojis for 5 minutes
Vérité : ton talent caché ?|Truth: your hidden talent?
Action : dis l’alphabet à l’envers en vocal|Dare: say the alphabet backwards in a voice note
Vérité : que ferais-tu de 24 heures invisible ?|Truth: what would you do with 24 invisible hours?
Action : décris ta journée comme un commentateur sportif 🎙️|Dare: describe your day like a sports commentator 🎙️`};
for(const k in JEUX)JEUX[k]=JEUX[k].split('\n').map(l=>l.split('|'));
if(typeof module!=='undefined')module.exports=JEUX;
