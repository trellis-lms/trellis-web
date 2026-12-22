/*
 * More of the sample learner's own words, so every topic has some, several languages meet in one topic,
 * and the vocabulary page has pages to turn. Due dates and intervals are written out rather than
 * drawn, because each word shows a stage: new, due today, young, well known, or often forgotten.
 */
import { WORD_TOPICS as T } from "./review.topics.constants";
import type { WordTopic } from "./review.types";

export type SampleLanguageWord = {
  language: string;
  surface: string;
  pronunciation: readonly string[];
  meaning: string;
  partOfSpeech: string;
  sentence: string;
  topic: WordTopic;
  /** Days until it is asked again; null for a word never answered. Less than the interval. */
  dueInDays: number | null;
  /** Days between the last answer and the next; a short one when left out. */
  intervalDays?: number;
  /** How often it was forgotten on the way. */
  lapses?: number;
};

type Row = readonly [
  surface: string,
  reading: string,
  meaning: string,
  partOfSpeech: "noun" | "verb" | "adj" | "adv",
  sentence: string,
  dueInDays: number | null,
  intervalDays?: number,
  lapses?: number,
];

const ROWS: Record<string, Partial<Record<WordTopic, readonly Row[]>>> = {
  en: {
    [T.HOME]: [
      ["blanket", "ˈblæŋkɪt", "cái chăn", "noun", "She wrapped the baby in a warm blanket.", 5, 14],
      ["ceiling", "ˈsiːlɪŋ", "trần nhà", "noun", "There is a small crack in the ceiling.", 0, 6, 3],
      ["drawer", "drɔː", "ngăn kéo", "noun", "Your keys are in the top drawer.", 18, 40],
      ["neighbour", "ˈneɪbə", "hàng xóm", "noun", "Our neighbour waters the plants for us.", 26, 45],
      ["tidy", "ˈtaɪdi", "gọn gàng", "adj", "He keeps his room tidy.", null],
      ["leak", "liːk", "rò rỉ", "verb", "The pipes leak when it is cold.", 1, 4, 1],
    ],
    [T.FOOD]: [
      ["recipe", "ˈresəpi", "công thức nấu ăn", "noun", "This recipe needs only three eggs.", 12, 30],
      ["ripe", "raɪp", "chín (trái cây)", "adj", "Wait until the mango is ripe.", 3, 9],
      ["stir", "stɜː", "khuấy", "verb", "Stir the soup so it does not burn.", 0, 5, 1],
      ["leftover", "ˈleftəʊvə", "đồ ăn thừa", "noun", "We had leftover rice for lunch.", null],
      ["spicy", "ˈspaɪsi", "cay", "adj", "Is this curry very spicy?", 33, 60],
    ],
    [T.CLOTHES]: [
      ["sleeve", "sliːv", "tay áo", "noun", "There is ink on your sleeve.", 2, 7, 2],
      ["casual", "ˈkæʒuəl", "thoải mái, thường ngày", "adj", "Wear something casual to the party.", 22, 35],
      ["fabric", "ˈfæbrɪk", "vải", "noun", "The fabric feels soft and light.", 8, 16],
      ["outfit", "ˈaʊtfɪt", "bộ trang phục", "noun", "She chose a new outfit for the interview.", null],
      ["fold", "fəʊld", "gấp", "verb", "Please fold the shirts neatly.", 0, 8],
    ],
    [T.HEALTH]: [
      ["symptom", "ˈsɪmptəm", "triệu chứng", "noun", "A fever is a common symptom of the flu.", 0, 9, 4],
      ["recover", "rɪˈkʌvə", "hồi phục", "verb", "It took him a week to recover.", 14, 28],
      [
        "prescription",
        "prɪˈskrɪpʃn",
        "đơn thuốc",
        "noun",
        "Take this prescription to the pharmacy.",
        1,
        3,
        5,
      ],
      ["dizzy", "ˈdɪzi", "chóng mặt", "adj", "I feel dizzy when I stand up fast.", 6, 13],
      ["wound", "wuːnd", "vết thương", "noun", "The nurse cleaned the wound.", null],
      ["balanced", "ˈbælənst", "cân bằng", "adj", "Eat a balanced diet every day.", 40, 62],
    ],
    [T.ANIMALS]: [
      ["feather", "ˈfeðə", "lông vũ", "noun", "A white feather lay on the path.", 9, 18],
      ["prey", "preɪ", "con mồi", "noun", "The eagle watched its prey.", 0, 4, 3],
      ["hatch", "hætʃ", "nở (trứng)", "verb", "The eggs hatch in three weeks.", 4, 10],
      ["herd", "hɜːd", "đàn (gia súc)", "noun", "A herd of elephants crossed the river.", 27, 50],
      ["dragon", "ˈdræɡən", "con rồng", "noun", "The girl found a small dragon.", 35, 70],
      ["tame", "teɪm", "đã thuần hoá", "adj", "The fox was almost tame.", null],
    ],
    [T.SPORTS]: [
      ["referee", "ˌrefəˈriː", "trọng tài", "noun", "The referee stopped the game.", 3, 8, 1],
      ["opponent", "əˈpəʊnənt", "đối thủ", "noun", "She shook hands with her opponent.", 0, 7],
      ["warm up", "wɔːm ʌp", "khởi động", "verb", "Always warm up before you run.", 16, 25],
      ["tournament", "ˈtʊənəmənt", "giải đấu", "noun", "Eight teams joined the tournament.", null],
      ["defeat", "dɪˈfiːt", "đánh bại", "verb", "They defeat every team at home.", 24, 38],
    ],
    [T.LAW]: [
      ["witness", "ˈwɪtnəs", "nhân chứng", "noun", "A witness saw the whole accident.", 2, 6, 3],
      ["guilty", "ˈɡɪlti", "có tội", "adj", "The jury found him guilty.", 11, 21],
      ["fine", "faɪn", "tiền phạt", "noun", "He paid a fine for parking there.", 0, 5],
      ["permit", "ˈpɜːmɪt", "giấy phép", "noun", "You need a permit to camp here.", 7, 15],
      ["steal", "stiːl", "ăn cắp", "verb", "Someone tried to steal my bike.", null],
    ],
    [T.PEOPLE]: [
      ["sibling", "ˈsɪblɪŋ", "anh chị em ruột", "noun", "Do you have a sibling?", 13, 27],
      ["ancestor", "ˈænsestə", "tổ tiên", "noun", "An ancestor of hers built this house.", 5, 11, 2],
      ["acquaintance", "əˈkweɪntəns", "người quen", "noun", "He is an acquaintance, not a friend.", 0, 3, 4],
      ["guest", "ɡest", "khách mời", "noun", "Every guest brought a small gift.", 30, 55],
    ],
    [T.WORK]: [
      ["promotion", "prəˈməʊʃn", "sự thăng chức", "noun", "She got a promotion after two years.", 10, 22],
      ["colleague", "ˈkɒliːɡ", "đồng nghiệp", "noun", "A colleague helped me with the report.", 1, 9],
      ["shift", "ʃɪft", "ca làm việc", "noun", "My shift ends at six.", null],
    ],
    [T.ARTS]: [
      ["audience", "ˈɔːdiəns", "khán giả", "noun", "The audience stood up and clapped.", 19, 32],
      ["rehearse", "rɪˈhɜːs", "tập dượt", "verb", "The band will rehearse on Friday.", 0, 6, 2],
      ["sculpture", "ˈskʌlptʃə", "tác phẩm điêu khắc", "noun", "The sculpture is made of ice.", null],
    ],
    [T.MONEY]: [
      ["refund", "ˈriːfʌnd", "tiền hoàn lại", "noun", "The shop gave me a full refund.", 4, 12],
      ["afford", "əˈfɔːd", "đủ tiền mua", "verb", "We cannot afford a new car.", 15, 24, 1],
    ],
    [T.TRAVEL]: [
      ["luggage", "ˈlʌɡɪdʒ", "hành lý", "noun", "Leave your luggage at the hotel.", 21, 36],
      ["delay", "dɪˈleɪ", "sự chậm trễ", "noun", "There is a delay of two hours.", 0, 10],
    ],
  },
  zh: {
    [T.HOME]: [["厨房", "chú fáng", "nhà bếp", "noun", "妈妈在厨房做饭。", 6, 12]],
    [T.CLOTHES]: [["裤子", "kù zi", "quần", "noun", "这条裤子太长了。", 3, 8, 1]],
    [T.HEALTH]: [["感冒", "gǎn mào", "cảm lạnh", "verb", "他昨天感冒了。", 0, 4, 3]],
    [T.ANIMALS]: [["熊猫", "xióng māo", "gấu trúc", "noun", "熊猫喜欢吃竹子。", 25, 48]],
    [T.SPORTS]: [["游泳", "yóu yǒng", "bơi", "verb", "我每个星期天去游泳。", 9, 17]],
    [T.WORK]: [["加班", "jiā bān", "làm thêm giờ", "verb", "今天晚上我要加班。", null]],
    [T.NATURE]: [["下雪", "xià xuě", "tuyết rơi", "verb", "北京冬天常常下雪。", 2, 7]],
  },
  ja: {
    [T.HOME]: [["窓", "mado", "cửa sổ", "noun", "窓を開けてください。", 1, 5]],
    [T.CLOTHES]: [["帽子", "bōshi", "mũ", "noun", "赤い帽子をかぶっています。", null]],
    [T.HEALTH]: [["頭痛", "zutsū", "đau đầu", "noun", "朝から頭痛がします。", 7, 14, 2]],
    [T.ANIMALS]: [["猫", "neko", "con mèo", "noun", "猫が椅子の上で寝ている。", 31, 58]],
    [T.NATURE]: [["桜", "sakura", "hoa anh đào", "noun", "公園の桜がきれいです。", 17, 29]],
  },
  ko: {
    [T.PEOPLE]: [["친구", "chingu", "bạn bè", "noun", "친구와 영화를 봤어요.", 28, 52]],
    [T.SPORTS]: [["축구", "chukgu", "bóng đá", "noun", "주말에 축구를 해요.", 4, 9]],
    [T.HEALTH]: [["병원", "byeongwon", "bệnh viện", "noun", "어제 병원에 갔어요.", null]],
    [T.SCHOOL]: [["숙제", "sukje", "bài tập về nhà", "noun", "숙제를 다 했어요.", 0, 6, 1]],
  },
  fr: {
    [T.HOME]: [["clé", "kle", "chìa khoá", "noun", "J'ai perdu la clé de la maison.", 8, 19]],
    [T.LAW]: [["loi", "lwa", "luật", "noun", "La loi est la même pour tous.", 5, 10]],
    [T.ANIMALS]: [["oiseau", "wa.zo", "con chim", "noun", "Un oiseau chante dans le jardin.", 0, 7, 2]],
    [T.CLOTHES]: [["chaussure", "ʃo.syʁ", "chiếc giày", "noun", "Il a perdu une chaussure.", null]],
  },
};

const SAMPLE_TOPIC_WORDS: readonly SampleLanguageWord[] = Object.entries(ROWS).flatMap(([language, topics]) =>
  Object.entries(topics).flatMap(([topic, rows]) =>
    rows.map(([surface, reading, meaning, partOfSpeech, sentence, dueInDays, intervalDays, lapses]) => ({
      language,
      surface,
      pronunciation: [reading],
      meaning,
      partOfSpeech,
      sentence,
      topic: topic as WordTopic,
      dueInDays,
      ...(intervalDays === undefined ? {} : { intervalDays }),
      ...(lapses === undefined ? {} : { lapses }),
    })),
  ),
);

export const SAMPLE_LANGUAGE_WORDS: readonly SampleLanguageWord[] = [
  {
    language: "zh",
    surface: "担心",
    pronunciation: ["dān xīn"],
    meaning: "lo lắng",
    partOfSpeech: "verb",
    sentence: "别担心，一切都会好的。",
    topic: T.FEELINGS,
    dueInDays: 0,
  },
  {
    language: "zh",
    surface: "护照",
    pronunciation: ["hù zhào"],
    meaning: "hộ chiếu",
    partOfSpeech: "noun",
    sentence: "出国旅行要带护照。",
    topic: T.TRAVEL,
    dueInDays: 4,
  },
  {
    language: "zh",
    surface: "面条",
    pronunciation: ["miàn tiáo"],
    meaning: "mì sợi",
    partOfSpeech: "noun",
    sentence: "我中午吃了一碗面条。",
    topic: T.FOOD,
    dueInDays: 0,
  },
  {
    language: "zh",
    surface: "便宜",
    pronunciation: ["pián yi"],
    meaning: "rẻ",
    partOfSpeech: "adj",
    sentence: "这家店的东西很便宜。",
    topic: T.MONEY,
    dueInDays: null,
  },
  {
    language: "ja",
    surface: "切符",
    pronunciation: ["kippu"],
    meaning: "vé tàu xe",
    partOfSpeech: "noun",
    sentence: "駅で切符を買いました。",
    topic: T.TRAVEL,
    dueInDays: 0,
  },
  {
    language: "ja",
    surface: "嬉しい",
    pronunciation: ["ureshii"],
    meaning: "vui mừng",
    partOfSpeech: "adj",
    sentence: "会えてとても嬉しいです。",
    topic: T.FEELINGS,
    dueInDays: 9,
  },
  {
    language: "ja",
    surface: "卵",
    pronunciation: ["tamago"],
    meaning: "trứng",
    partOfSpeech: "noun",
    sentence: "朝ごはんに卵を食べた。",
    topic: T.FOOD,
    dueInDays: 2,
  },
  {
    language: "ko",
    surface: "걱정",
    pronunciation: ["geokjeong"],
    meaning: "nỗi lo",
    partOfSpeech: "noun",
    sentence: "걱정이 많아서 잠을 못 잤어요.",
    topic: T.FEELINGS,
    dueInDays: 1,
  },
  {
    language: "ko",
    surface: "여행",
    pronunciation: ["yeohaeng"],
    meaning: "chuyến du lịch",
    partOfSpeech: "noun",
    sentence: "여름에 제주도로 여행을 갔어요.",
    topic: T.TRAVEL,
    dueInDays: null,
  },
  {
    language: "ko",
    surface: "김치",
    pronunciation: ["gimchi"],
    meaning: "kim chi",
    partOfSpeech: "noun",
    sentence: "김치는 맵지만 맛있어요.",
    topic: T.FOOD,
    dueInDays: 12,
  },
  {
    language: "fr",
    surface: "avocat",
    pronunciation: ["a.vɔ.ka"],
    meaning: "quả bơ",
    partOfSpeech: "noun",
    sentence: "J'ai mis de l'avocat dans la salade.",
    topic: T.FOOD,
    dueInDays: 0,
  },
  {
    language: "fr",
    surface: "vol",
    pronunciation: ["vɔl"],
    meaning: "chuyến bay",
    partOfSpeech: "noun",
    sentence: "Le vol pour Hanoï est retardé.",
    topic: T.TRAVEL,
    dueInDays: 6,
  },
  ...SAMPLE_TOPIC_WORDS,
];
