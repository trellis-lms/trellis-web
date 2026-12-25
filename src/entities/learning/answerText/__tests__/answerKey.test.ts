import { describe, expect, it } from "vitest";
import { answerKey } from "../answerKey";

type Pairs = readonly (readonly [string, string])[];

/** Spellings of one thing said aloud. */
const EQUAL: Record<string, Pairs> = {
  es: [
    ["¿Qué tal?", "qué tal"],
    ["ＯＫ １２３", "ok 123"],
    ["l’été", "l'été"],
    ["Cafe\u0301", "café"],
    ["  a   b ", "a b"],
    ["50 %", "50%"],
    ["ô-tô", "ô tô"],
    ["50 por ciento", "50%"],
    ["cincuenta por ciento", "cincuenta %"],
    ["sólo éste y aquélla", "solo este y aquella"],
    ["el guión", "el guion"],
    ["Sr. y Sra. Gómez", "señor y señora Gómez"],
    ["el Dr. Ruiz", "el doctor Ruiz"],
    ["Ud. y Uds.", "usted y ustedes"],
  ],
  it: [
    ["perche'", "perché"],
    ["perchè", "perché"],
    ["e' vero", "è vero"],
    ["la citta'", "la città"],
    ["perche’ no", "perché no"],
    ["20 per cento", "20%"],
    ["un po’", "un po'"],
  ],
  pt: [
    ["cinqüenta", "cinquenta"],
    ["10 por cento", "10%"],
    ["Sr. e Sra. Silva", "senhor e senhora Silva"],
    ["Dr. Lima", "doutor Lima"],
  ],
  vi: [
    ["Hòa bình", "Hoà bình"],
    ["thủy triều", "thuỷ triều"],
    ["khỏe không", "khoẻ không"],
    ["Thúy đến rồi", "Thuý đến rồi"],
    ["lý do", "lí do"],
    ["kỹ thuật", "kĩ thuật"],
    ["Mỹ", "Mĩ"],
    ["bác sỹ", "bác sĩ"],
    ["quý khách", "quí khách"],
    ["mười lăm", "15"],
    ["hai mươi mốt", "21"],
    ["ba mươi tư", "34"],
    ["ba mươi bốn", "ba mươi tư"],
    ["chín mươi nhăm", "95"],
    ["bảy giờ", "7 giờ"],
    ["năm mươi phần trăm", "50%"],
    ["mười năm", "10 năm"],
    ["hai mươi năm", "20 năm"],
    ["thứ tư", "thứ 4"],
  ],
  zh: [
    ["他說他會來", "他说他会来"],
    ["我有3個蘋果", "我有三个苹果"],
    ["她是我的老师", "他是我的老师"],
    ["它很好吃", "他很好吃"],
    ["你在哪里", "你在哪裡"],
    ["十月一日", "10月1日"],
    ["两点半", "2点半"],
    ["兩個", "2个"],
    ["百分之五十", "50%"],
    ["百分之百", "100%"],
    ["臺灣很漂亮", "台湾很漂亮"],
    ["您好", "您 好"],
    ["二〇二六年", "2026年"],
    ["二零二六年", "2026年"],
    ["一九九九年", "1999年"],
    ["一百零五", "105"],
    ["一百五", "150"],
    ["一千二百三十四", "1234"],
    ["三万", "3万"],
    ["两万五", "25000"],
    ["十二亿", "1200000000"],
    ["OK没问题", "ok 没问题"],
  ],
  "zh-TW": [["喫飯", "吃饭"]],
  ja: [
    ["コーヒー", "こーひー"],
    ["ｺｰﾋｰ", "コーヒー"],
    ["三人で行った", "3人で行った"],
    ["十時", "10時"],
    ["百円", "100円"],
    ["百五円", "105円"],
    ["千五百円", "1500円"],
    ["一万円", "10000円"],
    ["今日は、暑いですね。", "今日は暑いですね"],
  ],
  ko: [
    ["할 수 있어요", "할수있어요"],
    ["3시에 만나요", "세 시에 만나요"],
    ["10분 뒤에", "십 분 뒤에"],
    ["3개월", "삼 개월"],
    ["세 개", "3개"],
    ["스무 살", "20살"],
    ["스물한 살", "21살"],
    ["열두 시", "12시"],
    ["이십삼 일", "23일"],
    ["만 원", "10000원"],
    ["이만 오천 원", "25000원"],
    ["유월", "6월"],
    ["시월", "10월"],
  ],
  de: [
    ["Straße", "Strasse"],
    ["für dich", "fuer dich"],
    ["Tschüss", "Tschüß"],
  ],
  fr: [
    ["cœur", "coeur"],
    ["paraître", "paraitre"],
    ["sœur aînée", "soeur ainée"],
  ],
  ru: [
    ["ещё раз", "еще раз"],
    ["Ёлка", "елка"],
    ["1 процент", "1%"],
    ["3 процента", "3%"],
    ["пять процентов", "пять %"],
  ],
  en: [
    ["OK let's go", "Okay let's go"],
    ["Mr. Brown", "Mister Brown"],
    ["Dr. Smith", "Doctor Smith"],
    ["It's 10 percent", "It's 10%"],
    ["fifty per cent", "50%"],
    ["twenty-one", "twenty one"],
    ["twenty one dogs", "21 dogs"],
    ["I have three dogs", "I have 3 dogs"],
    ["ice-cream", "ice cream"],
    ["Don’t go", "don't go"],
  ],
};

/** Different sounds or different words, which must never be taken for each other. */
const DIFFERENT: Record<string, Pairs> = {
  es: [
    ["año", "ano"],
    ["papá", "papa"],
    ["sí", "si"],
    ["C#", "C"],
    ["1.5", "15"],
    ["esta", "está"],
    ["tú", "tu"],
    ["esté", "este"],
  ],
  it: [
    ["e", "è"],
    ["papa", "papà"],
    ["po'", "però"],
    ["da'", "dà"],
    ["fa'", "fà"],
    ["di'", "dì"],
    ["'la casa'", "la casà"],
  ],
  pt: [
    ["avô", "avó"],
    ["é", "e"],
    ["pais", "país"],
    ["dois", "duas"],
  ],
  vi: [
    ["ma", "má"],
    ["bà", "bá"],
    ["bạn", "bán"],
    ["đa", "da"],
    ["tay", "tai"],
    ["cơm", "com"],
    ["tôi", "tối"],
    ["đường", "dương"],
    ["hòa", "hóa"],
    ["mười năm", "15"],
    ["mười một", "11 một"],
    ["một hai ba", "123"],
    ["hai mươi mốt", "20 mốt"],
  ],
  zh: [
    ["买", "卖"],
    ["大", "太"],
    ["三四个", "34个"],
    ["三，四", "34"],
    ["一百五", "105"],
    ["二两", "22"],
    ["十两", "12"],
    ["万一", "10001"],
    ["mǎi", "mài"],
  ],
  ja: [
    ["かき", "がき"],
    ["はは", "ばば"],
    ["ハン", "パン"],
    ["カレ", "カレー"],
    ["すごーい", "すごい"],
    ["三四人", "34人"],
    ["來る", "来る"],
  ],
  ko: [
    ["불", "뿔"],
    ["달", "탈"],
    ["눈", "는"],
    ["개", "게"],
    ["삼 시", "세 시"],
    ["삼 분", "세 분"],
    ["삼 번", "세 번"],
    ["내일", "내1"],
    ["이번", "2번"],
  ],
  en: [
    ["year", "ear"],
    ["I'm", "I am"],
    ["gonna", "going to"],
    ["colour", "color"],
    ["it's", "its"],
    ["twenty one", "20 1"],
    ["seven thirty", "7:30"],
  ],
  de: [["schön", "schon"]],
  fr: [["pêche", "péché"]],
  ru: [
    ["мой", "мои"],
    ["и", "й"],
    ["два", "две"],
  ],
};

const casesOf = (table: Record<string, Pairs>) =>
  Object.entries(table).flatMap(([language, pairs]) => pairs.map(([a, b]) => ({ language, a, b })));

describe("answerKey", () => {
  it.each(casesOf(EQUAL))("$language: $a is $b", ({ language, a, b }) => {
    expect(answerKey(a, language)).toBe(answerKey(b, language));
  });

  it.each(casesOf(DIFFERENT))("$language: $a is not $b", ({ language, a, b }) => {
    expect(answerKey(a, language)).not.toBe(answerKey(b, language));
  });

  // Every text of both tables, plus the kind of input a rewrite could turn into a second match.
  const extra = ["", "  ", "!?", "%", "一 百 五", "삼 십 원", "세 시 시", "hai mươi, mốt", "thứ, tư"];
  const texts = [...casesOf(EQUAL), ...casesOf(DIFFERENT)].flatMap(({ language, a, b }) =>
    [a, b, ...extra].map((text) => ({ language, text })),
  );

  it("is stable: a key of a key is the same key", () => {
    for (const { language, text } of texts) {
      const key = answerKey(text, language);
      expect({ language, text, key: answerKey(key, language) }).toEqual({ language, text, key });
    }
  });
});
