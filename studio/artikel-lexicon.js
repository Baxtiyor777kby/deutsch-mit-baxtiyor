/** Common German nouns. The plural field is the nominative plural without its article.
 * An empty plural marks a word normally learned and used in the singular in this sense.
 * This compact source keeps each bilingual example beside its dictionary entry.
 */
const entries = `
das|Buch|kitob|Bücher|Dieses Buch gehört meiner Schwester.|Bu kitob singlimniki.
der|Tisch|stol|Tische|Die Schlüssel liegen auf dem Tisch.|Kalitlar stol ustida turibdi.
der|Stuhl|stul|Stühle|Neben dem Fenster steht ein freier Stuhl.|Deraza yonida bo‘sh stul bor.
die|Tür|eshik|Türen|Bitte schließen Sie die Tür leise.|Iltimos, eshikni sekin yoping.
das|Fenster|deraza|Fenster|Morgens öffne ich das Fenster.|Ertalab derazani ochaman.
die|Wohnung|xonadon|Wohnungen|Unsere Wohnung hat einen Balkon.|Xonadonimizning balkoni bor.
das|Haus|uy|Häuser|Vor dem Haus wächst ein Baum.|Uy oldida daraxt o‘sadi.
das|Zimmer|xona|Zimmer|Mein Zimmer ist klein und hell.|Xonam kichkina va yorug‘.
die|Küche|oshxona|Küchen|In unserer Küche ist Platz für vier Personen.|Oshxonamizda to‘rt kishiga joy bor.
das|Bad|yuvinish xonasi|Bäder|Das Bad befindet sich neben der Küche.|Yuvinish xonasi oshxona yonida joylashgan.
der|Garten|bog‘|Gärten|Im Garten pflanzt meine Mutter Tomaten.|Onam bog‘da pomidor ekadi.
der|Balkon|balkon|Balkone|Auf dem Balkon trinken wir gern Tee.|Balkonda choy ichishni yoqtiramiz.
die|Treppe|zina|Treppen|Diese Treppe führt zum Ausgang.|Bu zina chiqish joyiga olib boradi.
der|Aufzug|lift|Aufzüge|Der Aufzug fährt bis in den fünften Stock.|Lift oltinchi qavatgacha chiqadi.
der|Stock|qavat|Stockwerke|Wir wohnen im ersten Stock über dem Erdgeschoss.|Biz pastki qavatdan bir qavat yuqorida yashaymiz.
das|Dach|tom|Dächer|Nach dem Sturm wurde das Dach repariert.|Bo‘rondan keyin tom ta’mirlandi.
die|Wand|devor|Wände|An der Wand hängt eine alte Karte.|Devorda eski xarita osig‘liq.
der|Boden|pol|Böden|Nach dem Kochen wische ich den Boden.|Ovqat pishirgach, polni artaman.
das|Bett|karavot|Betten|Das Bett steht an der Wand.|Karavot devor yonida turibdi.
der|Schrank|shkaf|Schränke|Meine Jacke hängt im Schrank.|Kurtkam shkafda osig‘liq.
das|Regal|tokcha|Regale|Ich stelle das Wörterbuch ins Regal.|Lug‘atni tokchaga qo‘yaman.
die|Lampe|chiroq|Lampen|Abends lese ich unter dieser Lampe.|Kechqurun shu chiroq yorug‘ida kitob o‘qiyman.
der|Spiegel|ko‘zgu|Spiegel|Im Flur hängt ein großer Spiegel.|Dahlizda katta ko‘zgu osig‘liq.
der|Schlüssel|kalit|Schlüssel|Ich habe meinen Schlüssel im Büro vergessen.|Kalitimni idorada unutib qoldiribman.
das|Kissen|yostiq|Kissen|Auf dem Sofa liegt ein weiches Kissen.|Divanda yumshoq yostiq bor.
die|Decke|adyol|Decken|Im Winter brauche ich eine warme Decke.|Qishda menga issiq adyol kerak.
die|Uhr|soat|Uhren|Meine Uhr geht fünf Minuten vor.|Soatim besh daqiqa oldinda.
das|Bild|rasm|Bilder|Das Bild erinnert mich an meine Heimat.|Bu rasm menga vatanimni eslatadi.
die|Miete|ijara haqi|Mieten|Die monatliche Miete ist dieses Jahr gestiegen.|Bu yil oylik ijara haqi oshdi.
der|Nachbar|qo‘shni erkak|Nachbarn|Unser Nachbar hilft beim Umzug.|Qo‘shnimiz ko‘chishda yordam beryapti.
die|Nachbarin|qo‘shni ayol|Nachbarinnen|Unsere Nachbarin gießt die Blumen.|Qo‘shni ayol gullarga suv quyyapti.
die|Familie|oila|Familien|Meine Familie verbringt den Sonntag zusammen.|Oilamiz yakshanbani birga o‘tkazadi.
die|Mutter|ona|Mütter|Meine Mutter arbeitet in einer Schule.|Onam maktabda ishlaydi.
der|Vater|ota|Väter|Mein Vater holt mich vom Bahnhof ab.|Otam meni vokzaldan olib ketadi.
das|Kind|bola|Kinder|Das Kind bindet seine Schuhe selbst.|Bola oyoq kiyimining bog‘ichini o‘zi bog‘laydi.
der|Sohn|o‘g‘il farzand|Söhne|Ihr Sohn lernt gerade schwimmen.|Uning o‘g‘li hozir suzishni o‘rganyapti.
die|Tochter|qiz farzand|Töchter|Seine Tochter spielt gerne Schach.|Uning qizi shaxmat o‘ynashni yoqtiradi.
der|Bruder|aka yoki uka|Brüder|Mein kleiner Bruder sammelt Steine.|Ukam tosh yig‘adi.
die|Schwester|opa yoki singil|Schwestern|Meine ältere Schwester studiert in Berlin.|Opam Berlinda o‘qiydi.
der|Freund|do‘st (erkak)|Freunde|Ein Freund hat mir dieses Café empfohlen.|Bir do‘stim menga shu kafeni tavsiya qildi.
die|Freundin|dugona|Freundinnen|Morgen besuche ich eine Freundin.|Ertaga bir dugonamnikiga boraman.
der|Gast|mehmon|Gäste|Jeder Gast bekommt ein Glas Wasser.|Har bir mehmonga bir stakan suv beriladi.
der|Mensch|inson|Menschen|Jeder Mensch lernt in seinem eigenen Tempo.|Har bir inson o‘z sur’atida o‘rganadi.
die|Person|shaxs, kishi|Personen|Im Aufzug ist Platz für sechs Personen.|Liftga olti kishi sig‘adi.
der|Name|ism|Namen|Wie schreibt man Ihren Namen?|Ismingiz qanday yoziladi?
das|Alter|yosh||Das Alter der Kinder spielt hier keine Rolle.|Bu yerda bolalarning yoshi ahamiyatga ega emas.
die|Adresse|manzil|Adressen|Bitte schicken Sie mir Ihre neue Adresse.|Iltimos, yangi manzilingizni menga yuboring.
die|Nummer|raqam|Nummern|Ich habe die falsche Nummer gewählt.|Men raqamni noto‘g‘ri terdim.
der|Geburtstag|tug‘ilgan kun|Geburtstage|Zu meinem Geburtstag backt mein Bruder einen Kuchen.|Tug‘ilgan kunimga ukam pirog pishiradi.
das|Geschenk|sovg‘a|Geschenke|Wir suchen ein Geschenk für unseren Lehrer.|O‘qituvchimizga sovg‘a qidiryapmiz.
die|Schule|maktab|Schulen|Die Schule beginnt um acht Uhr.|Maktabda darslar soat sakkizda boshlanadi.
die|Klasse|sinf|Klassen|Unsere Klasse besucht morgen ein Museum.|Sinfimiz ertaga muzeyga boradi.
der|Lehrer|o‘qituvchi (erkak)|Lehrer|Der Lehrer erklärt die neue Regel.|O‘qituvchi yangi qoidani tushuntiryapti.
die|Lehrerin|o‘qituvchi (ayol)|Lehrerinnen|Die Lehrerin schreibt ein Beispiel an die Tafel.|O‘qituvchi doskaga bir misol yozadi.
der|Schüler|o‘quvchi bola|Schüler|Der Schüler liest den Text laut vor.|O‘quvchi matnni ovoz chiqarib o‘qiydi.
die|Schülerin|o‘quvchi qiz|Schülerinnen|Die Schülerin hat eine Frage zum Text.|O‘quvchi qizning matn bo‘yicha savoli bor.
die|Tafel|sinf doskasi|Tafeln|An der Tafel steht unser Stundenplan.|Dars jadvalimiz doskaga yozilgan.
das|Heft|daftar|Hefte|Im Heft notiere ich neue Wörter.|Daftarimga yangi so‘zlarni yozib boraman.
der|Stift|yozuv quroli, ruchka|Stifte|Mein Stift schreibt blau.|Ruchkam ko‘k rangda yozadi.
der|Bleistift|qalam|Bleistifte|Für die Skizze brauche ich einen Bleistift.|Chizgi uchun menga qalam kerak.
das|Papier|qog‘oz|Papiere|Schreib die Adresse auf ein Blatt Papier.|Manzilni bir varaq qog‘ozga yoz.
der|Text|matn|Texte|Lies zuerst den ganzen Text.|Avval butun matnni o‘qi.
das|Wort|so‘z|Wörter|Dieses Wort höre ich zum ersten Mal.|Bu so‘zni birinchi marta eshityapman.
der|Satz|gap|Sätze|Bilde einen Satz mit dem neuen Verb.|Yangi fe’l bilan bir gap tuz.
die|Frage|savol|Fragen|Ich habe noch eine Frage zur Aufgabe.|Topshiriq bo‘yicha yana bir savolim bor.
die|Antwort|javob|Antworten|Die Antwort steht im zweiten Absatz.|Javob ikkinchi xatboshida yozilgan.
die|Aufgabe|topshiriq|Aufgaben|Diese Aufgabe lösen wir zu zweit.|Bu topshiriqni ikkovlashib bajaramiz.
die|Übung|mashq|Übungen|Die Übung hilft mir beim Hören.|Bu mashq tinglab tushunishimga yordam beradi.
der|Fehler|xato|Fehler|Im letzten Satz habe ich einen Fehler entdeckt.|Oxirgi gapdan bir xato topdim.
die|Regel|qoida|Regeln|Zu jeder Regel suchen wir ein Beispiel.|Har bir qoidaga bir misol izlaymiz.
das|Beispiel|misol|Beispiele|Kannst du ein anderes Beispiel nennen?|Boshqa misol keltira olasanmi?
die|Sprache|til|Sprachen|Zu Hause sprechen wir zwei Sprachen.|Uyda ikki tilda gaplashamiz.
die|Aussprache|talaffuz||Ich übe die Aussprache mit kurzen Dialogen.|Qisqa suhbatlar orqali talaffuzimni mashq qilaman.
die|Grammatik|grammatika|Grammatiken|Mit Beispielen verstehe ich die Grammatik besser.|Misollar yordamida grammatikani yaxshiroq tushunaman.
das|Wörterbuch|lug‘at kitobi|Wörterbücher|Im Wörterbuch steht auch die Mehrzahl.|Lug‘atda ko‘plik shakli ham berilgan.
der|Artikel|artikl|Artikel|Ich lerne jedes Nomen mit seinem Artikel.|Har bir otni artikli bilan yodlayman.
das|Verb|fe’l|Verben|Im Nebensatz steht das Verb hier am Ende.|Bu ergash gapda fe’l oxirida turadi.
das|Nomen|ot (so‘z turkumi)|Nomen|Im Deutschen schreibt man Nomen groß.|Nemis tilida otlar bosh harf bilan yoziladi.
der|Kurs|kurs|Kurse|Mein Kurs findet zweimal pro Woche statt.|Kursim haftasiga ikki marta bo‘ladi.
die|Prüfung|imtihon|Prüfungen|Nächsten Monat lege ich die Prüfung ab.|Kelasi oy imtihon topshiraman.
das|Ergebnis|natija|Ergebnisse|Das Ergebnis bekommen wir per E-Mail.|Natijani elektron pochta orqali olamiz.
das|Zeugnis|baholar yoki malakani tasdiqlovchi hujjat|Zeugnisse|Am letzten Schultag bekomme ich mein Zeugnis.|O‘qishning oxirgi kunida baholarim yozilgan hujjatni olaman.
die|Note|baho|Noten|Für den Aufsatz bekam sie eine gute Note.|U insho uchun yaxshi baho oldi.
die|Pause|tanaffus|Pausen|In der Pause gehen wir kurz nach draußen.|Tanaffusda bir oz tashqariga chiqamiz.
die|Universität|universitet|Universitäten|An dieser Universität studiert mein Cousin.|Amakivachcham shu universitetda o‘qiydi.
die|Bibliothek|kutubxona|Bibliotheken|Die Bibliothek schließt heute früher.|Kutubxona bugun ertaroq yopiladi.
der|Stundenplan|dars jadvali|Stundenpläne|Unser Stundenplan hat sich geändert.|Dars jadvalimiz o‘zgardi.
die|Ausbildung|kasbiy ta’lim|Ausbildungen|Sie macht eine Ausbildung zur Köchin.|U oshpazlik bo‘yicha kasbiy ta’lim olyapti.
das|Studium|oliy ta’lim, universitetdagi o‘qish|Studien|Nach dem Studium möchte ich als Ingenieur arbeiten.|Oliy ta’limni tugatgach, muhandis bo‘lib ishlamoqchiman.
der|Beruf|kasb|Berufe|Welchen Beruf möchtest du später ausüben?|Kelajakda qaysi kasbda ishlamoqchisan?
die|Arbeit|ish|Arbeiten|Die Arbeit im Team macht mir Spaß.|Jamoada ishlash menga yoqadi.
der|Arbeitsplatz|ish joyi|Arbeitsplätze|Mein Arbeitsplatz liegt in der Nähe des Bahnhofs.|Ish joyim vokzal yaqinida.
das|Büro|idora, ofis|Büros|Im Büro teilen wir uns einen Drucker.|Idorada bir printerdan birgalikda foydalanamiz.
der|Kollege|hamkasb (erkak)|Kollegen|Ein Kollege übernimmt heute meinen Dienst.|Bugun mening navbatchiligimni hamkasbim bajaryapti.
die|Kollegin|hamkasb (ayol)|Kolleginnen|Meine Kollegin zeigt mir das neue Programm.|Hamkasbim menga yangi dasturdan foydalanishni ko‘rsatyapti.
die|Firma|firma, korxona|Firmen|Die Firma sucht neue Mitarbeiter.|Korxona yangi xodimlar qidirmoqda.
das|Team|jamoa|Teams|Unser Team trifft sich jeden Montag.|Jamoamiz har dushanba yig‘iladi.
der|Termin|belgilangan uchrashuv vaqti|Termine|Können wir den Termin auf Freitag verschieben?|Uchrashuvni juma kuniga ko‘chira olamizmi?
die|Besprechung|ish yuzasidan muhokama|Besprechungen|Die Besprechung dauert eine halbe Stunde.|Muhokama yarim soat davom etadi.
die|Bewerbung|ishga yoki o‘qishga topshiriladigan ariza|Bewerbungen|Ich habe meine Bewerbung gestern abgeschickt.|Kecha ishga kirish uchun arizamni yubordim.
der|Lebenslauf|tarjimai hol, CV|Lebensläufe|Im Lebenslauf nenne ich meine Berufserfahrung.|Tarjimai holimda ish tajribamni ko‘rsataman.
das|Praktikum|amaliyot|Praktika|Im Sommer mache ich ein Praktikum im Hotel.|Yozda mehmonxonada amaliyot o‘tayman.
der|Vertrag|shartnoma|Verträge|Bitte lesen Sie den Vertrag vor der Unterschrift.|Iltimos, imzolashdan oldin shartnomani o‘qing.
das|Gehalt|maosh|Gehälter|Mein Gehalt kommt am Monatsende.|Maoshim oy oxirida tushadi.
die|Erfahrung|tajriba|Erfahrungen|Beim Praktikum sammle ich praktische Erfahrung.|Amaliyot vaqtida amaliy tajriba orttiraman.
die|Stelle|ish o‘rni|Stellen|Ich interessiere mich für die freie Stelle.|Men bo‘sh ish o‘rniga qiziqyapman.
der|Chef|rahbar (erkak)|Chefs|Mein Chef hat den Urlaubsantrag genehmigt.|Rahbarim ta’til uchun arizamni tasdiqladi.
die|Chefin|rahbar (ayol)|Chefinnen|Unsere Chefin stellt das neue Projekt vor.|Rahbarimiz yangi loyihani tanishtiryapti.
das|Projekt|loyiha|Projekte|Für das Projekt brauchen wir zwei Wochen.|Loyihaga bizga ikki hafta kerak.
die|Schicht|ish smenasi|Schichten|Meine Schicht beginnt um sechs Uhr morgens.|Ish smenam ertalab soat oltida boshlanadi.
die|Straße|ko‘cha|Straßen|Unsere Straße ist nachts sehr ruhig.|Ko‘chamiz kechasi juda tinch bo‘ladi.
der|Weg|yo‘l|Wege|Kennst du den kürzesten Weg zum Markt?|Bozorga eng qisqa yo‘lni bilasanmi?
die|Stadt|shahar|Städte|Wir fahren am Samstag in die Stadt.|Shanba kuni shaharga boramiz.
das|Dorf|qishloq|Dörfer|In diesem Dorf gibt es eine kleine Schule.|Bu qishloqda kichkina maktab bor.
der|Platz|maydon|Plätze|Der Markt findet auf dem großen Platz statt.|Bozor katta maydonda bo‘ladi.
die|Brücke|ko‘prik|Brücken|Wir gehen zu Fuß über die Brücke.|Ko‘prikdan piyoda o‘tamiz.
die|Ampel|svetofor|Ampeln|An der nächsten Ampel biegen wir links ab.|Keyingi svetofordan chapga burilamiz.
der|Bahnhof|temiryo‘l vokzali|Bahnhöfe|Der Bahnhof ist zehn Minuten zu Fuß entfernt.|Vokzalgacha piyoda o‘n daqiqalik yo‘l.
die|Haltestelle|bekat|Haltestellen|Die nächste Haltestelle heißt Rathaus.|Keyingi bekat «Rathaus» deb ataladi.
der|Bus|avtobus|Busse|Der Bus fährt alle zwanzig Minuten.|Avtobus har yigirma daqiqada qatnaydi.
der|Zug|poyezd|Züge|Unser Zug fährt von Gleis zwei ab.|Poyezdimiz ikkinchi yo‘ldan jo‘naydi.
das|Gleis|temiryo‘l izi, vokzaldagi yo‘l|Gleise|Das Gleis wurde kurzfristig geändert.|Poyezd jo‘naydigan yo‘l oxirgi paytda o‘zgartirildi.
die|Bahn|temiryo‘l transporti|Bahnen|Zur Arbeit fahre ich mit der Bahn.|Ishga poyezdda boraman.
das|Fahrrad|velosiped|Fahrräder|Mit dem Fahrrad bin ich schneller zu Hause.|Velosipedda uyga tezroq yetib boraman.
das|Auto|mashina|Autos|Am Wochenende wasche ich das Auto.|Dam olish kunida mashinani yuvaman.
der|Flughafen|aeroport|Flughäfen|Zum Flughafen nehmen wir den Bus.|Aeroportga avtobusda boramiz.
das|Flugzeug|samolyot|Flugzeuge|Das Flugzeug landet in wenigen Minuten.|Samolyot bir necha daqiqadan keyin qo‘nadi.
die|Reise|sayohat|Reisen|Unsere Reise beginnt in Hamburg.|Sayohatimiz Hamburgda boshlanadi.
der|Urlaub|mehnat ta’tili, dam olish|Urlaube|Im Urlaub schalte ich mein Diensthandy aus.|Ta’tilda xizmat telefonimni o‘chirib qo‘yaman.
der|Koffer|chamadon|Koffer|Mein Koffer wiegt zwölf Kilo.|Chamadonim o‘n ikki kilo keladi.
die|Tasche|sumka|Taschen|Meine Fahrkarte steckt in der Tasche.|Chiptam sumkamda.
der|Pass|pasport|Pässe|Für die Reise brauche ich einen gültigen Pass.|Sayohat uchun menga amal qiladigan pasport kerak.
die|Fahrkarte|yo‘l chiptasi|Fahrkarten|Die Fahrkarte ist den ganzen Tag gültig.|Yo‘l chiptasi kun bo‘yi amal qiladi.
das|Ticket|chipta|Tickets|Das Ticket können Sie online kaufen.|Chiptani internet orqali sotib olishingiz mumkin.
das|Hotel|mehmonxona|Hotels|Unser Hotel liegt direkt am Fluss.|Mehmonxonamiz daryo bo‘yida joylashgan.
die|Unterkunft|turar joy|Unterkünfte|Für die erste Nacht suchen wir eine Unterkunft.|Birinchi kecha uchun turar joy qidiryapmiz.
die|Verspätung|kechikish|Verspätungen|Der Zug hat zehn Minuten Verspätung.|Poyezd o‘n daqiqa kechikyapti.
die|Abfahrt|jo‘nash|Abfahrten|Bis zur Abfahrt haben wir noch Zeit.|Jo‘nashga hali vaqtimiz bor.
die|Ankunft|yetib kelish|Ankünfte|Nach der Ankunft rufe ich dich an.|Yetib borganimdan keyin senga qo‘ng‘iroq qilaman.
der|Fahrplan|qatnov jadvali|Fahrpläne|Der neue Fahrplan gilt ab Montag.|Yangi qatnov jadvali dushanbadan kuchga kiradi.
die|Verbindung|transport qatnovi, bog‘lanish|Verbindungen|Am Abend gibt es keine direkte Verbindung.|Kechqurun to‘g‘ridan to‘g‘ri qatnov yo‘q.
der|Eingang|kirish joyi|Eingänge|Wir treffen uns vor dem Eingang.|Kirish joyining oldida uchrashamiz.
der|Ausgang|chiqish joyi|Ausgänge|Folgen Sie den Schildern zum Ausgang.|Chiqish joyiga ko‘rsatkichlar bo‘yicha boring.
das|Geschäft|do‘kon|Geschäfte|Dieses Geschäft verkauft gebrauchte Fahrräder.|Bu do‘kon ishlatilgan velosipedlarni sotadi.
der|Markt|bozor|Märkte|Auf dem Markt kaufe ich frisches Gemüse.|Bozordan yangi sabzavot sotib olaman.
der|Preis|narx|Preise|Der Preis steht auf dem Schild.|Narx lavhachada yozilgan.
das|Geld|pul||Ich spare Geld für einen Sprachkurs.|Til kursi uchun pul yig‘ayapman.
die|Rechnung|hisob-varaq|Rechnungen|Könnten Sie mir bitte die Rechnung bringen?|Iltimos, hisobni olib kelasizmi?
das|Angebot|taklif|Angebote|Das Angebot gilt nur bis Freitag.|Taklif faqat juma kunigacha amal qiladi.
die|Kasse|kassa|Kassen|An der Kasse wartet schon eine lange Schlange.|Kassada allaqachon uzun navbat kutib turibdi.
der|Kunde|mijoz (erkak)|Kunden|Der Kunde fragt nach dem Preis.|Mijoz narxini so‘rayapti.
die|Kundin|mijoz (ayol)|Kundinnen|Die Kundin möchte mit Karte bezahlen.|Mijoz karta bilan to‘lamoqchi.
der|Verkäufer|sotuvchi (erkak)|Verkäufer|Der Verkäufer zeigt mir ein anderes Modell.|Sotuvchi menga boshqa modelni ko‘rsatyapti.
die|Verkäuferin|sotuvchi (ayol)|Verkäuferinnen|Die Verkäuferin packt das Geschenk ein.|Sotuvchi sovg‘ani o‘rab beryapti.
das|Konto|bank hisobi|Konten|Das Geld ist schon auf meinem Konto.|Pul allaqachon hisobimga tushgan.
die|Quittung|kvitansiya, chek|Quittungen|Bitte bewahren Sie die Quittung auf.|Iltimos, chekni saqlab qo‘ying.
der|Rabatt|chegirma|Rabatte|Mit dieser Karte bekomme ich einen Rabatt.|Shu karta bilan chegirma olaman.
das|Brot|non|Brote|Für das Frühstück hole ich frisches Brot.|Nonushta uchun yangi non olib kelaman.
das|Brötchen|kichik non, bulochka|Brötchen|Ich bestelle zwei Brötchen mit Käse.|Pishloqli ikkita bulochka buyurtma qilaman.
der|Apfel|olma|Äpfel|Für den Kuchen brauche ich drei Äpfel.|Pirog uchun menga uchta olma kerak.
die|Birne|nok|Birnen|Die Birnen im Garten sind jetzt reif.|Bog‘dagi noklar hozir pishgan.
die|Banane|banan|Bananen|Ich nehme eine Banane zur Schule mit.|Maktabga o‘zim bilan bitta banan olib boraman.
die|Kartoffel|kartoshka|Kartoffeln|Für die Suppe schäle ich Kartoffeln.|Sho‘rva uchun kartoshka archiyapman.
die|Tomate|pomidor|Tomaten|Schneide die Tomaten in kleine Stücke.|Pomidorlarni mayda bo‘laklarga to‘g‘ra.
der|Reis|guruch||Der Reis ist in zehn Minuten fertig.|Guruch o‘n daqiqadan keyin tayyor bo‘ladi.
das|Ei|tuxum|Eier|Für diesen Teig brauchen wir nur ein Ei.|Bu xamirga atigi bitta tuxum kerak.
die|Milch|sut||Für meinen Kaffee nehme ich warme Milch.|Qahvamga iliq sut qo‘shaman.
der|Käse|pishloq||Der Käse kommt aus einer kleinen Molkerei.|Bu pishloq kichik sut korxonasida tayyorlanadi.
die|Butter|sariyog‘||Ich streiche Butter auf mein Brot.|Nonimga sariyog‘ suraman.
das|Wasser|suv||Nach dem Sport trinke ich viel Wasser.|Sportdan keyin ko‘p suv ichaman.
der|Tee|choy|Tees|Der Tee ist noch zu heiß.|Choy hali juda issiq.
der|Kaffee|qahva|Kaffees|Mein Kaffee ist schon kalt.|Qahvam allaqachon sovib qolgan.
das|Glas|stakan|Gläser|Darf ich noch ein Glas Wasser haben?|Yana bir stakan suv olsam bo‘ladimi?
die|Tasse|finjon|Tassen|Die blaue Tasse gehört meinem Vater.|Ko‘k finjon otamniki.
der|Teller|likopcha|Teller|Stell die Teller bitte auf den Tisch.|Iltimos, likopchalarni stolga qo‘y.
der|Löffel|qoshiq|Löffel|Für die Suppe brauche ich einen Löffel.|Sho‘rva ichishga menga qoshiq kerak.
die|Gabel|sanchqi|Gabeln|Meine Gabel ist auf den Boden gefallen.|Sanchqim polga tushib ketdi.
das|Messer|pichoq|Messer|Mit diesem Messer schneide ich Brot.|Bu pichoq bilan non kesaman.
die|Flasche|shisha idish, butilka|Flaschen|Ich fülle die Flasche mit Wasser.|Idishni suv bilan to‘ldiraman.
das|Frühstück|nonushta|Frühstücke|Zum Frühstück esse ich oft Haferflocken.|Nonushtada ko‘pincha suli yormasi yeyman.
der|Hunger|ochlik||Nach der langen Reise habe ich Hunger.|Uzoq safardan keyin qornim ochdi.
der|Durst|chanqoq||Nach dem Lauf hatte ich großen Durst.|Yugurganimdan keyin juda chanqadim.
das|Essen|ovqat|Essen|Das Essen ist in fünf Minuten fertig.|Ovqat besh daqiqadan keyin tayyor bo‘ladi.
das|Restaurant|restoran|Restaurants|Für heute Abend reservieren wir einen Tisch im Restaurant.|Bugun kechga restorandan stol band qilamiz.
die|Speisekarte|taomnoma|Speisekarten|Auf der Speisekarte stehen auch vegetarische Gerichte.|Taomnomada go‘shtsiz taomlar ham bor.
das|Gericht|taom|Gerichte|Dieses Gericht kenne ich aus meiner Kindheit.|Bu taomni bolaligimdan bilaman.
der|Tag|kun|Tage|Der Kurs dauert fünf Tage.|Kurs besh kun davom etadi.
die|Woche|hafta|Wochen|Nächste Woche besuche ich meine Großeltern.|Kelasi hafta buvim bilan bobomnikiga boraman.
der|Monat|oy (vaqt birligi)|Monate|In einem Monat beginnt mein Kurs.|Bir oydan keyin kursim boshlanadi.
das|Jahr|yil|Jahre|Seit einem Jahr lerne ich Deutsch.|Bir yildan beri nemis tilini o‘rganyapman.
die|Stunde|soat (vaqt birligi)|Stunden|Die Fahrt dauert genau eine Stunde.|Yo‘l roppa-rosa bir soat davom etadi.
die|Minute|daqiqa|Minuten|Der Bus kommt in drei Minuten.|Avtobus uch daqiqadan keyin keladi.
die|Zeit|vaqt|Zeiten|Am Nachmittag habe ich Zeit zum Lernen.|Tushdan keyin o‘qishga vaqtim bor.
das|Wochenende|hafta oxiri|Wochenenden|Am Wochenende kochen wir zusammen.|Hafta oxirida birga ovqat pishiramiz.
der|Morgen|tong, ertalab|Morgen|Am Morgen ist der Park fast leer.|Ertalab bog‘ deyarli bo‘sh bo‘ladi.
der|Abend|oqshom|Abende|Wir hatten gestern einen schönen Abend.|Kecha oqshomni yaxshi o‘tkazdik.
die|Nacht|tun|Nächte|In der Nacht ist Schnee gefallen.|Tunda qor yog‘di.
das|Wetter|ob-havo||Das Wetter bleibt morgen trocken.|Ertaga ob-havo yog‘insiz bo‘ladi.
der|Regen|yomg‘ir||Wegen des Regens bleiben wir drinnen.|Yomg‘ir tufayli ichkarida qolamiz.
die|Sonne|quyosh|Sonnen|Am Nachmittag scheint wieder die Sonne.|Tushdan keyin yana quyosh chiqadi.
der|Wind|shamol|Winde|Heute weht ein starker Wind.|Bugun kuchli shamol esyapti.
die|Wolke|bulut|Wolken|Eine dunkle Wolke zieht über die Stadt.|Shahar uzra qora bulut suzib o‘tyapti.
der|Baum|daraxt|Bäume|Unter diesem Baum sitzen wir gern.|Shu daraxt tagida o‘tirishni yoqtiramiz.
die|Blume|gul|Blumen|Zum Geburtstag schenke ich ihr Blumen.|Tug‘ilgan kunida unga gullar sovg‘a qilaman.
der|Wald|o‘rmon|Wälder|Wir wandern am Sonntag durch den Wald.|Yakshanba kuni o‘rmon bo‘ylab piyoda sayr qilamiz.
der|Fluss|daryo|Flüsse|Der Fluss fließt mitten durch die Stadt.|Daryo shaharning qoq o‘rtasidan oqib o‘tadi.
der|Berg|tog‘|Berge|Vom Berg aus sieht man das ganze Tal.|Tog‘dan butun vodiy ko‘rinadi.
das|Meer|dengiz|Meere|Im Sommer fahren wir ans Meer.|Yozda dengiz bo‘yiga boramiz.
die|Umwelt|atrof-muhit||Weniger Plastik ist gut für die Umwelt.|Plastmassani kamroq ishlatish atrof-muhit uchun foydali.
der|Müll|chiqindi||Im Haus trennen wir unseren Müll.|Uyda chiqindilarimizni saralaymiz.
die|Energie|energiya|Energien|Durch bessere Fenster sparen wir Energie.|Sifatliroq derazalar tufayli energiyani tejaymiz.
das|Klima|iqlim|Klimata|Das Klima in den Bergen ist kühler.|Tog‘larda iqlim salqinroq.
der|Kopf|bosh|Köpfe|Seit heute Morgen tut mir der Kopf weh.|Bugun ertalabdan beri boshim og‘riyapti.
die|Hand|qo‘l panjasi|Hände|Vor dem Essen wasche ich mir die Hände.|Ovqatdan oldin qo‘llarimni yuvaman.
das|Auge|ko‘z|Augen|Schließ für einen Moment die Augen.|Ko‘zlaringni bir zumga yum.
das|Ohr|quloq|Ohren|Die Mütze hält meine Ohren warm.|Qalpoq quloqlarimni issiq tutadi.
der|Zahn|tish|Zähne|Ich putze mir zweimal am Tag die Zähne.|Tishlarimni kuniga ikki marta tozalayman.
der|Arzt|shifokor (erkak)|Ärzte|Mein Arzt erklärt mir die Untersuchung.|Shifokorim tekshiruv qanday o‘tishini tushuntiradi.
die|Ärztin|shifokor (ayol)|Ärztinnen|Die Ärztin bittet mich ins Zimmer.|Shifokor meni xonaga taklif qilyapti.
die|Apotheke|dorixona|Apotheken|Die nächste Apotheke ist gleich um die Ecke.|Eng yaqin dorixona shundoqqina burchak ortida.
das|Krankenhaus|shifoxona|Krankenhäuser|Meine Tante arbeitet im Krankenhaus.|Xolam shifoxonada ishlaydi.
die|Gesundheit|salomatlik||Meine Gesundheit ist mir wichtig.|Salomatligim men uchun muhim.
der|Schmerz|og‘riq|Schmerzen|Der Schmerz im Knie lässt langsam nach.|Tizzamdagi og‘riq asta-sekin kamaymoqda.
das|Medikament|dori|Medikamente|Die Apothekerin erklärt mir das Medikament.|Dorixonachi menga dori haqida tushuntiryapti.
die|Versicherung|sug‘urta|Versicherungen|Die Versicherung übernimmt einen Teil der Kosten.|Sug‘urta xarajatlarning bir qismini qoplaydi.
das|Handy|mobil telefon|Handys|Mein Handy ist im Rucksack.|Telefonim ryukzakda.
der|Computer|kompyuter|Computer|Der Computer startet heute sehr langsam.|Kompyuter bugun juda sekin yoqilyapti.
die|Nachricht|xabar|Nachrichten|Sobald ich ankomme, schicke ich dir eine Nachricht.|Yetib borishim bilan senga xabar yuboraman.
der|Brief|xat|Briefe|Diesen Brief habe ich von meinem Onkel bekommen.|Bu xatni amakimdan oldim.
die|E-Mail|elektron xat|E-Mails|Bitte bestätigen Sie den Termin per E-Mail.|Iltimos, uchrashuv vaqtini elektron xat orqali tasdiqlang.
das|Gespräch|suhbat|Gespräche|Das Gespräch mit meiner Lehrerin war hilfreich.|O‘qituvchim bilan suhbat menga foyda berdi.
die|Meinung|fikr|Meinungen|Meiner Meinung nach brauchen wir mehr Zeit.|Fikrimcha, bizga ko‘proq vaqt kerak.
der|Vorteil|afzallik|Vorteile|Der größte Vorteil ist der kurze Arbeitsweg.|Eng katta afzalligi ish joyining yaqinligidir.
der|Nachteil|kamchilik|Nachteile|Ein Nachteil sind die hohen Kosten.|Yuqori xarajatlar kamchiliklardan biri.
der|Grund|sabab|Gründe|Was ist der Grund für die Verspätung?|Kechikishning sababi nima?
die|Ursache|sabab, kelib chiqish omili|Ursachen|Die Ursache des Problems ist noch unklar.|Muammoning sababi hali noma’lum.
die|Folge|oqibat|Folgen|Eine Folge des Sturms war der Stromausfall.|Bo‘ron oqibatida elektr ta’minoti uzildi.
die|Lösung|yechim|Lösungen|Gemeinsam finden wir eine Lösung.|Birgalikda yechim topamiz.
die|Entscheidung|qaror|Entscheidungen|Diese Entscheidung treffe ich erst morgen.|Bu qarorni faqat ertaga qabul qilaman.
die|Möglichkeit|imkoniyat|Möglichkeiten|Gibt es eine günstigere Möglichkeit?|Arzonroq variant bormi?
die|Gelegenheit|qulay fursat|Gelegenheiten|Ich nutze jede Gelegenheit zum Sprechen.|Gapirish uchun har bir qulay fursatdan foydalanaman.
das|Ziel|maqsad|Ziele|Mein Ziel ist ein sicherer Umgang mit der Sprache.|Maqsadim tildan ishonch bilan foydalana olishdir.
der|Vorschlag|taklif, tavsiya|Vorschläge|Dein Vorschlag passt gut zu unserem Plan.|Taklifing rejamizga mos keladi.
die|Bedingung|shart|Bedingungen|Unter dieser Bedingung mache ich mit.|Shu shart bilan qatnashaman.
die|Voraussetzung|zarur shart|Voraussetzungen|Berufserfahrung ist eine Voraussetzung für die Stelle.|Bu ish o‘rniga kirish uchun ish tajribasi zarur.
die|Verantwortung|mas’uliyat||Für diesen Bereich trage ich die Verantwortung.|Bu soha uchun men javobgarman.
die|Unterstützung|ko‘mak||Ohne deine Unterstützung wäre das schwieriger.|Sening yordaming bo‘lmasa, bu qiyinroq bo‘lardi.
die|Entwicklung|rivojlanish|Entwicklungen|Wir beobachten die Entwicklung der Preise.|Narxlarning o‘zgarishini kuzatib boramiz.
die|Begründung|asos, dalillangan izoh|Begründungen|Zu jeder Antwort schreiben wir eine kurze Begründung.|Har bir javobga qisqacha asos yozamiz.
das|Argument|dalil|Argumente|Für diesen Vorschlag gibt es gute Argumente.|Bu taklifni yoqlash uchun asosli dalillar bor.
der|Unterschied|farq|Unterschiede|Kannst du den Unterschied genauer erklären?|Farqini aniqroq tushuntirib bera olasanmi?
der|Vergleich|taqqoslash|Vergleiche|Im Vergleich zum Vorjahr ist die Wohnung teurer.|O‘tgan yilgiga qaraganda xonadon qimmatroq.
die|Gesellschaft|jamiyat|Gesellschaften|Freiwillige leisten viel für die Gesellschaft.|Ko‘ngillilar jamiyat uchun ko‘p ish qiladilar.
das|Gesetz|qonun|Gesetze|Das neue Gesetz gilt ab Januar.|Yangi qonun yanvardan kuchga kiradi.
die|Behörde|davlat idorasi|Behörden|Bei welcher Behörde muss ich mich anmelden?|Qaysi davlat idorasida ro‘yxatdan o‘tishim kerak?
der|Antrag|rasmiy ariza|Anträge|Den Antrag können Sie online stellen.|Arizani internet orqali topshirishingiz mumkin.
die|Frist|belgilangan muddat|Fristen|Die Frist für die Anmeldung endet am Freitag.|Ro‘yxatdan o‘tish muddati juma kuni tugaydi.
das|Formular|ariza blankasi, shakl|Formulare|Bitte füllen Sie das Formular vollständig aus.|Iltimos, blankani to‘liq to‘ldiring.
die|Unterschrift|imzo|Unterschriften|Auf der letzten Seite fehlt Ihre Unterschrift.|Oxirgi sahifaga imzoingiz qo‘yilmagan.
der|Nachweis|tasdiqlovchi hujjat|Nachweise|Als Nachweis reicht eine Kopie des Zeugnisses.|Tasdiq sifatida shahodatnoma nusxasi yetarli.
die|Beschwerde|shikoyat|Beschwerden|Meine Beschwerde wurde innerhalb eines Tages beantwortet.|Shikoyatimga bir kun ichida javob berildi.
die|Rückmeldung|javob, fikr-mulohaza|Rückmeldungen|Vielen Dank für Ihre schnelle Rückmeldung.|Tez javob berganingiz uchun tashakkur.
die|Maßnahme|chora-tadbir|Maßnahmen|Mit dieser Maßnahme wollen wir Wasser sparen.|Bu chora bilan suvni tejamoqchimiz.
die|Herausforderung|murakkab vazifa, sinov|Herausforderungen|Die erste Präsentation war für mich eine Herausforderung.|Birinchi taqdimot men uchun sinov bo‘ldi.
das|Verhalten|xulq-atvor||Sein Verhalten im Team hat sich verändert.|Uning jamoadagi xulq-atvori o‘zgardi.
die|Gewohnheit|odat|Gewohnheiten|Jeden Abend zu lesen ist meine neue Gewohnheit.|Har oqshom kitob o‘qish yangi odatim bo‘ldi.
die|Beziehung|munosabat|Beziehungen|Sie hat eine gute Beziehung zu ihren Eltern.|Uning ota-onasi bilan munosabati yaxshi.
der|Erfolg|muvaffaqiyat|Erfolge|Die bestandene Prüfung ist ein großer Erfolg für mich.|Imtihondan o‘tganim men uchun katta muvaffaqiyat.
das|Missverständnis|tushunmovchilik|Missverständnisse|Durch ein Gespräch konnten wir das Missverständnis klären.|Suhbat orqali tushunmovchilikka oydinlik kiritdik.
die|Zusammenarbeit|hamkorlik||Die Zusammenarbeit mit unserem Partner läuft gut.|Hamkorimiz bilan ishlarimiz yaxshi ketyapti.
`.trim();

const formAliases = {
  Buch: ['Buches', 'Buchs', 'Büchern'],
  Haus: ['Hauses', 'Häusern'],
  Kind: ['Kindes', 'Kindern'],
  Name: ['Namens'],
  Mensch: ['Menschen'],
  Schule: ['Schulen'],
  Baum: ['Baumes', 'Bäumen'],
  Stadt: ['Städten'],
  Bahnhof: ['Bahnhöfen'],
  Zug: ['Zuges', 'Zügen'],
  Mann: ['Mannes', 'Männern'],
  Wort: ['Wortes', 'Wörtern', 'Worte', 'Worten'],
  'E-Mail': ['Email', 'E Mail'],
  Fluss: ['Flusses', 'Flüssen'],
  Klima: ['Klimas'],
  Balkon: ['Balkons'],
};

export const nouns = entries.split('\n').map((line) => {
  const [article, word, uz, plural, deExample, uzExample] = line.split('|');
  return { article, word, uz, deExample, uzExample, plural, aliases: formAliases[word] || [] };
});
