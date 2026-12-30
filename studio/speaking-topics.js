// Practice prompts, suggested German sentence starters, and sample answers.
const library = {
  A1: [
    ['Sich vorstellen',
      ['Wie heißt du und woher kommst du?', 'Ismingiz nima va qayerdansiz?', 'Ich heiße …|Mening ismim …', 'Ich komme aus …|Men …danman', 'Ich heiße Aziza. Ich komme aus Usbekistan.'],
      ['Welche Sprachen sprichst du?', 'Qaysi tillarda gaplashasiz?', 'Ich spreche …|Men … tilida gaplashaman', 'Ich lerne …|Men … tilini o‘rganyapman', 'Ich spreche Usbekisch und ein bisschen Russisch. Jetzt lerne ich Deutsch.'],
      ['Was machst du gern am Wochenende?', 'Dam olish kunlari nima qilishni yoqtirasiz?', 'Am Wochenende …|Dam olish kunlari …', 'Ich … gern.|Men …ni yoqtiraman.', 'Am Wochenende koche ich gern. Ich höre auch Musik.']],
    ['Im Café',
      ['Was möchten Sie trinken?', 'Nima ichishni xohlaysiz?', 'Ich hätte gern …|Men … istardim', 'Für mich bitte …|Menga … bering, iltimos', 'Ich hätte gern einen Tee, bitte.'],
      ['Möchten Sie auch etwas essen?', 'Yegulik ham xohlaysizmi?', 'Ja, bitte …|Ha, … bering, iltimos', 'Nein, danke.|Yo‘q, rahmat.', 'Ja, bitte ein Stück Apfelkuchen.'],
      ['Wie möchten Sie bezahlen?', 'Qanday to‘lamoqchisiz?', 'Mit Karte, bitte.|Karta bilan, iltimos.', 'Ich bezahle bar.|Men naqd to‘layman.', 'Mit Karte, bitte. Vielen Dank!']],
  ],
  A2: [
    ['Einen Ausflug planen',
      ['Wohin möchtest du am Samstag fahren?', 'Shanba kuni qayerga bormoqchisan?', 'Ich würde gern nach … fahren.|Men …ga borishni istardim.', 'Wir könnten … besuchen.|…ga borib ko‘rishimiz mumkin.', 'Ich würde gern nach Samarkand fahren. Dort könnten wir den Registan besuchen.'],
      ['Wie kommen wir dorthin?', 'U yerga qanday boramiz?', 'Wir können mit … fahren.|Biz …da bora olamiz.', 'Das dauert ungefähr …|Bu taxminan … davom etadi.', 'Wir können mit dem Zug fahren. Das dauert ungefähr zwei Stunden.'],
      ['Wann und wo treffen wir uns?', 'Qachon va qayerda uchrashamiz?', 'Treffen wir uns um …?|Soat …da uchrashamizmi?', 'Vor dem Bahnhof passt es gut.|Vokzal oldi yaxshi joy.', 'Treffen wir uns um acht Uhr vor dem Bahnhof?']],
    ['Einen Termin verschieben',
      ['Warum können Sie morgen nicht kommen?', 'Nega ertaga kela olmaysiz?', 'Leider kann ich … nicht.|Afsuski, … qila olmayman.', 'Ich muss …|Men … qilishim kerak.', 'Leider kann ich morgen nicht kommen. Ich muss länger arbeiten.'],
      ['Wann hätten Sie stattdessen Zeit?', 'O‘rniga qaysi vaqtda vaqtingiz bor?', 'Am Freitag hätte ich Zeit.|Juma kuni vaqtim bo‘lardi.', 'Passt Ihnen …?|Sizga … mos keladimi?', 'Am Freitag hätte ich ab zwei Uhr Zeit. Passt Ihnen drei Uhr?'],
      ['Wie bestätigen Sie den neuen Termin?', 'Yangi uchrashuvni qanday tasdiqlaysiz?', 'Dann bis …|Unda …gacha.', 'Vielen Dank fürs Verschieben.|Vaqtni o‘zgartirganingiz uchun rahmat.', 'Dann bis Freitag um drei Uhr. Vielen Dank fürs Verschieben.']],
  ],
  B1: [
    ['Buchtausch gemeinsam planen',
      ['Wo könnten wir eine Buchtauschbörse veranstalten?', 'Kitob almashish tadbirini qayerda o‘tkaza olamiz?', 'Ich schlage vor, dass wir …|… qilishimizni taklif qilaman.', 'Wie wäre es mit …?|… bo‘lsa-chi?', 'Wie wäre es mit der Stadtbibliothek? Dort gibt es viel Platz und viele Leute kennen den Ort.'],
      ['Wann passt es möglichst vielen Leuten?', 'Qaysi vaqt ko‘pchilikka mos keladi?', 'Für mich käme … infrage.|Men uchun … mos kelardi.', 'Das hätte den Vorteil, dass …|Buning afzalligi shundaki, …', 'Für mich käme Samstagnachmittag infrage. Das hätte den Vorteil, dass viele Leute frei haben.'],
      ['Wie machen wir auf die Veranstaltung aufmerksam?', 'Tadbir haqida odamlarga qanday xabar beramiz?', 'Wir könnten … ankündigen.|Biz …ni e’lon qila olamiz.', 'Ich kümmere mich um …|Men … bilan shug‘ullanaman.', 'Wir könnten die Veranstaltung im Kurschat ankündigen. Ich kümmere mich um das Plakat.']],
    ['Ein Fest im Sprachkurs planen',
      ['Was wollen wir beim Fest machen?', 'Bayramda nima qilmoqchimiz?', 'Meine Idee wäre, …|Mening taklifim … bo‘lardi.', 'Wir könnten zuerst …|Avval … qilishimiz mumkin.', 'Meine Idee wäre, dass jede Person ein Gericht mitbringt. Danach könnten wir ein Spiel spielen.'],
      ['Was müssen wir vorbereiten und wer hilft?', 'Nimani tayyorlashimiz kerak va kim yordam beradi?', 'Könntest du … übernehmen?|…ni o‘z zimmangga ola olasanmi?', 'Ich kann mich um … kümmern.|Men … bilan shug‘ullana olaman.', 'Ich kann mich um die Getränke kümmern. Könntest du die Einkaufsliste übernehmen?'],
      ['Was machen wir, falls es regnet?', 'Yomg‘ir yog‘sa nima qilamiz?', 'Falls es regnet, …|Yomg‘ir yog‘sa, …', 'Als Alternative könnten wir …|Boshqa variant sifatida … qilishimiz mumkin.', 'Falls es regnet, feiern wir im Kursraum. Ich frage morgen, ob der Raum frei ist.']],
    ['Über Erfahrungen berichten',
      ['Erzählen Sie von einer Situation, in der Sie Deutsch benutzt haben.', 'Nemis tilini ishlatgan bir vaziyatingiz haqida ayting.', 'Als ich … war, …|Men …da bo‘lganimda, …', 'Zuerst habe ich …|Avval men … qildim.', 'Als ich in Berlin war, habe ich nach dem Weg gefragt. Zuerst war ich nervös, aber die Person hat mich verstanden.'],
      ['Was war daran besonders schwierig?', 'Bu vaziyatda nima ayniqsa qiyin edi?', 'Mir fiel es schwer, …|Menga … qilish qiyin bo‘ldi.', 'Ich habe nicht alles verstanden, weil …|Hammasini tushunmadim, chunki …', 'Mir fiel es schwer, die Antwort zu verstehen, weil die Person sehr schnell gesprochen hat.'],
      ['Was würden Sie beim nächsten Mal anders machen?', 'Keyingi safar nimani boshqacha qilardingiz?', 'Beim nächsten Mal würde ich …|Keyingi safar … qilardim.', 'Ich könnte höflich darum bitten, …|…ni xushmuomalalik bilan so‘rashim mumkin.', 'Beim nächsten Mal würde ich gleich fragen: Könnten Sie bitte etwas langsamer sprechen?']],
  ],
  B2: [
    ['Mit dem Rad zur Arbeit',
      ['Sollten Firmen einen Bonus fürs Radfahren zahlen?', 'Korxonalar ishga velosipedda kelganlarga bonus berishi kerakmi?', 'Meiner Ansicht nach wäre …|Mening fikrimcha, … bo‘lardi.', 'Dafür spricht vor allem, dass …|Buni yoqlovchi asosiy dalil: …', 'Meiner Ansicht nach wäre ein Bonus sinnvoll, sofern er freiwillig bleibt. Dafür spricht vor allem, dass er einen Anreiz schafft, das Auto stehen zu lassen.'],
      ['Was spricht gegen diese Idee?', 'Bu g‘oyaga qarshi qanday dalil bor?', 'Andererseits sollte man bedenken, dass …|Boshqa tomondan, …ni hisobga olish kerak.', 'Dagegen lässt sich einwenden, dass …|Bunga qarshi … deb e’tiroz bildirish mumkin.', 'Andererseits sollte man bedenken, dass manche Beschäftigte auf das Auto angewiesen sind. Ein reiner Fahrradbonus könnte für sie unfair sein.'],
      ['Wie sähe ein fairer Kompromiss aus?', 'Adolatli murosa qanday bo‘lishi mumkin?', 'Ein möglicher Kompromiss wäre, …|Mumkin bo‘lgan murosa … bo‘lardi.', 'Davon würden sowohl … als auch … profitieren.|Bundan … ham, … ham foyda ko‘rardi.', 'Ein möglicher Kompromiss wäre, ein Mobilitätsbudget anzubieten. Davon würden sowohl Radfahrende als auch Beschäftigte mit einem Monatsticket profitieren.']],
    ['Digitale Kurse und Präsenzunterricht',
      ['Wie beurteilen Sie Online-Unterricht im Vergleich zum Präsenzunterricht?', 'Onlayn ta’limni yuzma-yuz ta’limga qiyoslab qanday baholaysiz?', 'Verglichen mit … bietet …|…ga qiyoslaganda … imkonini beradi.', 'Aus meiner Sicht kommt es darauf an, …|Mening nazarimda, bu …ga bog‘liq.', 'Verglichen mit Präsenzkursen bieten Online-Kurse mehr Flexibilität. Aus meiner Sicht kommt es aber darauf an, wie viel Austausch der Unterricht ermöglicht.'],
      ['Welche Gruppen könnten dabei benachteiligt sein?', 'Bunda qaysi guruhlar qiyin ahvolda qolishi mumkin?', 'Man darf nicht außer Acht lassen, dass …|…ni e’tibordan chetda qoldirmaslik kerak.', 'Insbesondere … könnten …|Ayniqsa … …ga duch kelishi mumkin.', 'Man darf nicht außer Acht lassen, dass manche Lernende zu Hause keinen ruhigen Arbeitsplatz haben. Für sie kann ein Online-Kurs schwieriger sein.'],
      ['Welches Modell würden Sie vorschlagen?', 'Qaysi usulni taklif qilardingiz?', 'Sinnvoll erschiene mir eine Kombination aus …|Menga … uyg‘unligi ma’qul ko‘rinar edi.', 'Auf diese Weise ließe sich …|Shu usul bilan … qilish mumkin bo‘lardi.', 'Sinnvoll erschiene mir eine Kombination aus Online-Übungen und wöchentlichen Treffen. Auf diese Weise ließe sich Flexibilität mit regelmäßigem Austausch verbinden.']],
    ['Eine Initiative in der Stadt organisieren',
      ['Wie könnte Ihre Stadt Lebensmittelverschwendung reduzieren?', 'Shahringiz ovqat isrofini qanday kamaytirishi mumkin?', 'Ein erster Schritt bestünde darin, …|Birinchi qadam …dan iborat bo‘lar edi.', 'Ich würde … in Betracht ziehen.|…ni ko‘rib chiqardim.', 'Ein erster Schritt bestünde darin, überschüssige Lebensmittel aus Supermärkten an soziale Einrichtungen weiterzugeben.'],
      ['Welche Hürden könnten bei der Umsetzung auftreten?', 'Buni amalga oshirishda qanday to‘siqlar bo‘lishi mumkin?', 'Eine Hürde könnte darin bestehen, dass …|To‘siqlardan biri shuki, …', 'Um dem vorzubeugen, …|Buning oldini olish uchun, …', 'Eine Hürde könnte darin bestehen, dass gekühlte Lebensmittel regelmäßig abgeholt werden müssen. Um dem vorzubeugen, sollte die Stadt feste Abholzeiten vereinbaren.'],
      ['Woran würden Sie erkennen, ob das Projekt erfolgreich ist?', 'Loyiha muvaffaqiyatini nimadan bilardingiz?', 'Den Erfolg könnte man daran messen, …|Muvaffaqiyatni … orqali o‘lchash mumkin.', 'Ausschlaggebend wäre für mich, dass …|Men uchun hal qiluvchi narsa …', 'Den Erfolg könnte man daran messen, wie viele Lebensmittel pro Woche weitergegeben werden. Ausschlaggebend wäre für mich, dass zugleich weniger Lebensmittel entsorgt werden.']],
  ],
};

export const topics = Object.fromEntries(Object.entries(library).map(([level, rows]) => [
  level,
  rows.map(([title, ...prompts]) => ({
    title,
    prompts: prompts.map(([de, uz, start, follow, model]) => ({
      de, uz, model,
      phrases: [start, follow].map(line => { const [de, uz] = line.split('|'); return { de, uz }; }),
    })),
  })),
]));
