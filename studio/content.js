import {lessonWords,sentencePractice} from './lesson8.js';
export {sentencePractice};
export const levels=['A1','A2','B1','B2'];
// Question, correct answer, distractors, Uzbek explanation.
const grammarRows={
A1:[
['Ich ___ aus Taschkent.','komme','kommst','kommt','Ich bilan fe’l odatda -e qo‘shimchasini oladi.'],
['___ Tasche gehört Lea.','Die','Der','Das','Tasche ayol jinsidagi ot. Bosh kelishikda die Tasche ishlatiladi.'],
['Wir treffen uns ___ Dienstag.','am','im','um','Hafta kunlari bilan am ishlatiladi.'],
['Ich habe ___ Bruder.','einen','ein','eine','Haben dan keyin Akkusativ keladi. Ein Bruder → einen Bruder.'],
['Wo ___ du?','wohnst','wohne','wohnt','Du bilan wohnen fe’li wohnst bo‘ladi.'],
['Der Kurs beginnt ___ neun Uhr.','um','am','im','Aniq soat oldidan um ishlatiladi.'],
['Das ist Anna. ___ lernt Deutsch.','Sie','Ihr','Er','Anna o‘rnida sie shaxs olmoshi ishlatiladi.'],
['Ich trinke ___ Kaffee, nur Tee.','keinen','keine','kein','Der Kaffee Akkusativda keinen Kaffee bo‘ladi.']],
A2:[
['Gestern ___ ich nach Köln gefahren.','bin','habe','werde','Yo‘nalish bildiruvchi fahren Perfektda sein bilan keladi.'],
['Kannst du ___ helfen?','mir','mich','mein','Helfen fe’li Dativ talab qiladi. Ich → mir.'],
['Wir fahren mit ___ Bahn.','der','die','den','Mit dan keyin Dativ keladi. Die Bahn → der Bahn.'],
['Heute ist es ___ als gestern.','wärmer','warm','am wärmsten','Als bilan taqqoslashda Komparativ ishlatiladi.'],
['Ich bleibe zu Hause, weil ich krank ___.','bin','sein','sind','Weil ergash gapida tuslangan fe’l oxirga boradi.'],
['Hast du die E-Mail schon ___?','geschrieben','schreiben','schrieb','Perfekt shakli haben + geschrieben.'],
['Ich stelle die Tasse auf ___ Tisch.','den','dem','der','Qayerga qo‘yyapman? Yo‘nalish uchun auf den Tisch ishlatiladi.']],
B1:[
['Ich übe weiter, ___ die Aufgabe schwierig ist.','obwohl','damit','sobald','Obwohl qiyinchilikka qaramay harakat davom etishini bildiradi.'],
['Wenn ich mehr Zeit hätte, ___ ich öfter lesen.','würde','werde','wurde','Haqiqatga zid shart uchun Konjunktiv II ishlatiladi.'],
['Das ist die Frau, ___ mir geholfen hat.','die','der','den','Ergash gapda ayol harakatni bajaryapti. Shuning uchun Nominativ die kerak.'],
['Er freut sich ___ das Treffen morgen.','auf','an','für','Sich auf etwas freuen kelajakdagi voqeani kutishni bildiradi.'],
['Ich lerne Deutsch, um in Berlin ___.','zu studieren','studiere','studiert','Um … zu maqsadni bildiradi.'],
['Der Zug fiel aus. ___ kam ich zu spät.','Deshalb','Obwohl','Weil','Deshalb oqibatni bildiradi va undan keyin tuslangan fe’l keladi.'],
['Die Pakete ___ jeden Morgen geliefert.','werden','haben','sind gewesen','Jarayon passivi werden + Partizip II bilan tuziladi.'],
['Ich weiß nicht, ___ der Kurs morgen stattfindet.','ob','als','trotzdem','Ha yoki yo‘q javobli bilvosita savol ob bilan boshlanadi.']],
B2:[
['Wir stimmen zu, ___ die Kosten gedeckt sind.','sofern','anstatt','indem','Sofern muayyan shart bajarilishini bildiradi.'],
['___ der hohen Nachfrage gibt es freie Plätze.','Trotz','Währenddessen','Obwohl','Trotz + Genitiv zidlikni ifodalaydi.'],
['Das Problem lässt sich leicht ___.','lösen','gelöst','löste','Sich lassen + Infinitiv imkoniyatni bildiradi.'],
['Je früher wir beginnen, ___ eher sind wir fertig.','desto','damit','denn','Je … desto ikki o‘zgarish orasidagi bog‘liqlikni ko‘rsatadi.'],
['Sie spart Papier, ___ sie Dokumente digital versendet.','indem','falls','seit','Indem ish qanday usul bilan bajarilishini bildiradi.'],
['Das Team, ___ Vorschlag angenommen wurde, feiert.','dessen','deren','denen','Das Team birlik va o‘rta jinsda. Egalik uchun dessen kerak.'],
['Hätte ich davon gewusst, ___ ich früher gekommen.','wäre','würde','hätte','O‘tmishdagi amalga oshmagan holat uchun wäre … gekommen ishlatiladi.']]
};
export function question(row,extras={}){return {prompt:row[0],answer:row[1],choices:row.slice(1,4),note:row[4],...extras};}
export const grammar=Object.fromEntries(levels.map(level=>[level,grammarRows[level].map(row=>question(row))]));
const cards={
A1:[
['der Bahnhof','vokzal','Der Bahnhof liegt im Zentrum.'],['die Straße','ko‘cha','Unsere Straße ist ruhig.'],['die Fahrkarte','chipta','Eine Fahrkarte nach Berlin, bitte.'],['lernen','o‘rganmoq','Ich lerne jeden Tag Deutsch.'],['links','chapda','Die Apotheke ist links.'],['geradeaus','to‘g‘riga','Gehen Sie bitte geradeaus.'],['Guten Morgen!','Xayrli tong!','Guten Morgen! Wie geht es Ihnen?'],['Danke schön!','Katta rahmat!','Danke schön für Ihre Hilfe!']],
A2:[
['umsteigen','boshqa transportga o‘tmoq','In Köln müssen wir umsteigen.'],['die Verspätung','kechikish','Der Zug hat zehn Minuten Verspätung.'],['der Termin','uchrashuv vaqti','Ich habe morgen einen Termin.'],['vereinbaren','kelishib belgilamoq','Wir vereinbaren einen Termin.'],['die Haltestelle','bekat','Die nächste Haltestelle ist am Markt.'],['die Kreuzung','chorraha','An der Kreuzung gehen Sie rechts.'],['Bescheid sagen','xabar bermoq','Kannst du mir morgen Bescheid sagen?'],['einverstanden sein','rozi bo‘lmoq','Mit dem Vorschlag bin ich einverstanden.']],
B1:[
['unterwegs sein','yo‘lda bo‘lmoq','Ich bin noch unterwegs.'],['verschieben','boshqa vaqtga ko‘chirmoq','Können wir das Treffen auf Freitag verschieben?'],['sich verabreden','uchrashishga kelishmoq','Wir verabreden uns vor dem Museum.'],['die Gelegenheit','imkoniyat','Das ist eine gute Gelegenheit, Deutsch zu sprechen.'],['der Vorschlag','taklif','Dein Vorschlag gefällt mir.'],['in Frage kommen','mos kelmoq','Für mich kommt der Vormittag in Frage.'],['sich lohnen','arziydigan bo‘lmoq','Der Besuch lohnt sich.'],['eine Rolle spielen','ahamiyatga ega bo‘lmoq','Zeit spielt bei der Planung eine wichtige Rolle.']],
B2:[
['in Betracht ziehen','inobatga olmoq','Wir sollten beide Möglichkeiten in Betracht ziehen.'],['die Voraussetzung','zarur shart','Geduld ist eine wichtige Voraussetzung.'],['Stellung nehmen','munosabat bildirmoq','Ich möchte zu diesem Vorschlag Stellung nehmen.'],['nachvollziehbar','tushunarli, asosli','Ihre Entscheidung ist für mich nachvollziehbar.'],['abwägen','taroziga solmoq','Wir müssen die Vor- und Nachteile abwägen.'],['zur Verfügung stehen','ixtiyorda bo‘lmoq','Der Raum steht uns bis Freitag zur Verfügung.'],['die Auswirkung','ta’sir, oqibat','Die Änderung hat positive Auswirkungen.'],['eine Entscheidung treffen','qaror qabul qilmoq','Wir müssen heute eine Entscheidung treffen.']]
};
export const decks=Object.fromEntries(levels.map(l=>[l,cards[l].map(([de,uz,example])=>({de,uz,example}))]));
decks.lesson=[{de:'handeln',uz:'harakat qilmoq',example:'Wir müssen gemeinsam handeln.'},...lessonWords];
export const phrases={A1:[decks.A1[6],decks.A1[7]],A2:[decks.A2[6],decks.A2[7]],B1:[decks.B1[0],decks.B1[5],decks.B1[6],decks.B1[7]],B2:[decks.B2[0],decks.B2[2],decks.B2[5],decks.B2[7]]};
const routeRow=['Die Linie U8 fährt heute nur bis Alexanderplatz. Ab dort bringt Sie ein Bus zum Museum.','Wie kommen Sie ab Alexanderplatz zum Museum?','Mit dem Bus.','Mit der U8.','Zu Fuß.','Ab dort degani shu yerdan boshlab. Matnda keyingi transport avtobus ekani aytilgan.'];
export const berlin={
A1:[question(['Wo ist der ___? Ich möchte mit dem Zug fahren.','Bahnhof','Kühlschrank','Garten','Poyezdga chiqish uchun vokzalga boramiz.']),question(['Gehen Sie geradeaus. Was sollen Sie tun?','To‘g‘riga yurish.','Chapga burilish.','To‘xtash.','Geradeaus yo‘nalishni to‘g‘riga deb ko‘rsatadi.']),grammar.A1[5]],
A2:[question(['Am Alexanderplatz müssen Sie ___. Nehmen Sie dort die U2.','umsteigen','einladen','anrufen','Umsteigen bir transportdan boshqasiga o‘tishni bildiradi.']),question(['Der Zug kommt um 14:20 Uhr statt um 14:10 Uhr. Wie viel Verspätung hat er?','Zehn Minuten.','Zwanzig Minuten.','Eine Stunde.','14:10 dan 14:20 gacha o‘n daqiqa.']),grammar.A2[2]],
B1:[question(routeRow.slice(1),{passage:routeRow[0]}),question(['Könnten Sie mir sagen, ___ der Bus abfährt?','wann','wenn','als','Vaqtni so‘rovchi bilvosita savolda wann ishlatiladi.']),question(['Jemand schlägt ein Treffen um drei vor. Wie stimmen Sie zu?','Drei Uhr passt mir gut.','Leider bin ich verhindert.','Das habe ich verpasst.','Passt mir gut uchrashuv vaqti sizga mos kelishini bildiradi.'])],
B2:[question(['Die Museumsinsel ist heute nur eingeschränkt erreichbar. Was bedeutet das?','Einige Wege dorthin sind gesperrt.','Alle Museen sind geschlossen.','Der Eintritt ist kostenlos.','Eingeschränkt erreichbar u yerga borish imkoniyati cheklanganini bildiradi.']),question(['Wir könnten eine andere Route in Betracht ___.','ziehen','geben','tragen','In Betracht ziehen biror variantni ko‘rib chiqish degani.']),grammar.B2[4]]};
export const talks={
A1:['Sich vorstellen','Wie heißt du und woher kommst du?','Welche Sprachen sprichst du?','Was machst du gern am Wochenende?'],
A2:['Einen Ausflug planen','Wohin möchtest du am Samstag fahren?','Wie kommen wir dorthin?','Wann und wo treffen wir uns?'],
B1:['Gemeinsam etwas planen','Wir möchten eine Buchtauschbörse organisieren. Wo könnten wir sie veranstalten?','Welche Zeit passt dir und warum?','Wie machen wir andere auf die Veranstaltung aufmerksam?'],
B2:['Argumente abwägen','Sollten Firmen einen Bonus fürs Radfahren zahlen? Wie siehst du das?','Was spricht gegen deinen Vorschlag?','Welcher Kompromiss wäre für beide Seiten fair?']};
export const writes={
A1:{title:'Eine kurze Nachricht',brief:'Do‘stingizni shanba kuni bog‘ga taklif qiling.',points:['Taklif qiling','Vaqt va joyni ayting','Javob so‘rang'],sample:'Hallo Nina, hast du am Samstag Zeit? Wir können uns um drei im Park treffen. Kommst du mit? Liebe Grüße, Ali'},
A2:{title:'Einen Termin verschieben',brief:'Til kursingiz o‘qituvchisiga ertangi uchrashuvni ko‘chirish haqida yozing.',points:['Sababini ayting','Yangi vaqt taklif qiling','Tasdiq so‘rang'],sample:'Liebe Frau Berg, morgen kann ich leider nicht kommen, weil ich arbeiten muss. Hätten Sie am Freitag um zehn Uhr Zeit? Bitte geben Sie mir kurz Bescheid. Viele Grüße, Ali'},
B1:{title:'Beim Umzug helfen',brief:'Qo‘shningiz shanba kuni ko‘chadi. Uning yordam so‘rab yozgan xatiga javob qaytaring.',points:['Yordam bera olishingizni ayting','Qachon borishingizni yozing','Nima olib borishingizni ayting','Biror tafsilotni so‘rang'],sample:'Liebe Sofia, danke für deine Nachricht. Am Samstag helfe ich dir gern beim Umzug. Ab zehn Uhr habe ich Zeit. Ich kann ein paar große Kartons und Werkzeug mitbringen. Soll ich direkt zur neuen Wohnung kommen? Schreib mir bitte die Adresse. Bis Samstag! Viele Grüße, Ali'},
B2:{title:'Eine Beschwerde formulieren',brief:'Pulini to‘lagan onlayn seminaringiz ikki marta bekor qilindi. Tashkilotchiga rasmiy shikoyat yozing.',points:['Va’da qilingan xizmatni tasvirlang','Bekor qilinish oqibatini tushuntiring','Talabingizni asoslang','Aniq yechim taklif qiling'],sample:'Sehr geehrte Damen und Herren, ich habe den Workshop gebucht, weil Sie einen festen Termin zugesagt hatten. Nach zwei kurzfristigen Absagen konnte ich meine Präsentation nicht rechtzeitig vorbereiten. Ich bitte Sie daher um Erstattung der Teilnahmegebühr. Alternativ würde ich einen verbindlichen Ersatztermin in der kommenden Woche akzeptieren. Mit freundlichen Grüßen, Ali Karimov'}};
export const exam={
 B1:[question(['Was ändert sich am Donnerstag?','Der Raum.','Die Anfangszeit.','Die Lehrkraft.','Zieht … in Raum 18 um xona o‘zgarishini anglatadi.'],{type:'Lesen',passage:'Wegen der Bauarbeiten zieht der Deutschkurs am Donnerstag in Raum 18 um. Die Anfangszeit bleibt gleich. Bringen Sie bitte auch Ihren Ausweis mit.'}),
 {...grammar.B1[0],type:'Sprachbausteine'},question(['Wann soll Sara am Haupteingang sein?','Um 18 Uhr.','Um 17 Uhr.','Um 18:30 Uhr.','Komm bitte um sechs kechki soat oltini bildiradi.'],{type:'Hören',audio:'Hallo Sara, hier ist Jan. Wir wollten uns um fünf vor dem Kino treffen. Der Film beginnt erst um halb sieben. Komm bitte um sechs zum Haupteingang.'})],
 B2:[question(['Was hat der Stadtrat beschlossen?','Den Versuch fortzusetzen.','Werktags mehr Busse einzusetzen.','Den Fahrplan endgültig festzulegen.','Verlängert den Testbetrieb sinov muddati uzaytirilishini anglatadi.'],{type:'Lesen',passage:'Der Stadtrat verlängert den Testbetrieb der Nachtbusse. Zwar waren die Fahrgastzahlen unter der Woche gering, doch am Wochenende reichten die Plätze kaum aus. Erst nach dem Winter soll über den dauerhaften Fahrplan entschieden werden.'}),
 {...grammar.B2[0],type:'Sprachbausteine'},question(['Wer darf die Bibliothek sonntags vorerst nutzen?','Angemeldete Mitglieder.','Alle Besucher.','Nur Mitarbeitende.','Auf angemeldete Mitglieder beschränkt faqat ro‘yxatdan o‘tgan a’zolarni anglatadi.'],{type:'Hören',audio:'Im Podcast hieß es zunächst, die Bibliothek werde sonntags für alle geöffnet. Die Leiterin stellte später klar, dass der Zugang an diesem Tag vorerst auf angemeldete Mitglieder beschränkt bleibt.'})]};
