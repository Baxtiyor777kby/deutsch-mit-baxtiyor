export const speakingParts = [
  {
    title: 'Einander kennenlernen',
    uz: 'Tanishish',
    prompt: 'Stellen Sie sich vor. Erzählen Sie, warum Sie Deutsch lernen. Stellen Sie Ihrem Partner danach eine Frage.',
    points: ['O‘zim haqimda qisqa gapirdim.', 'Nemis tilini nega o‘rganishimni aytdim.', 'Suhbatdoshimga savol berdim.'],
    phrases: [
      ['Ich lerne Deutsch, weil …', 'Men nemis tilini o‘rganyapman, chunki …'],
      ['Und wie ist das bei Ihnen?', 'Sizda-chi, qanday?'],
    ],
    model: 'Ich komme aus Usbekistan und lerne seit einem Jahr Deutsch. Ich möchte später in Deutschland studieren. Und warum lernen Sie Deutsch?',
  },
  {
    title: 'Über ein Thema sprechen',
    uz: 'Mavzu bo‘yicha suhbat',
    prompt: 'Lena fährt gern mit dem Fahrrad zur Arbeit. Sie spart Geld, aber bei Regen nimmt sie den Bus. Fassen Sie ihre Meinung kurz zusammen. Was denken Sie darüber? Nennen Sie ein Beispiel.',
    points: ['Berilgan fikrni qisqacha bayon qildim.', 'O‘z fikrimni sabab bilan aytdim.', 'Hayotimdan misol keltirdim.'],
    phrases: [
      ['In meinem Text geht es um …', 'Mening matnimda … haqida gap boradi.'],
      ['Aus meiner Erfahrung …', 'O‘z tajribamdan aytsam, …'],
    ],
    model: 'Lena fährt meistens mit dem Fahrrad, weil es günstiger ist. Ich finde das praktisch. In meiner Stadt nehme ich aber oft den Bus, weil es auf meinem Weg keinen Radweg gibt.',
  },
  {
    title: 'Gemeinsam etwas planen',
    uz: 'Birgalikda reja tuzish',
    prompt: 'Ihr Deutschkurs möchte einen Ausflug machen. Schlagen Sie einen Ort und einen Termin vor. Ihr Partner sagt: „Am Samstag kann ich leider nicht.“ Finden Sie eine Alternative. Wer organisiert was?',
    points: ['Joy va vaqt taklif qildim.', 'Sherigimning javobiga muqobil taklif berdim.', 'Qaysi ishni kim bajarishini aytdim.'],
    phrases: [
      ['Wie wäre es mit …?', '… bo‘lsa-chi?'],
      ['Ich kümmere mich um … Könnten Sie … übernehmen?', 'Men … bilan shug‘ullanaman. Siz …ni zimmangizga ola olasizmi?'],
    ],
    model: 'Wir könnten das Stadtmuseum besuchen. Wenn Samstag nicht passt, wie wäre es mit Sonntag um elf? Ich kaufe die Eintrittskarten. Könnten Sie den Treffpunkt im Kurschat teilen?',
  },
];

export const sprintSeconds = 60;
export function remainingSeconds(deadline, now = Date.now()) {
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}
