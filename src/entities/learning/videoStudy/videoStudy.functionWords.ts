import { CONTENT_LANGUAGES } from "./videoStudy.constants";

/*
 * Words that carry grammar rather than meaning, and so never become blanks. Only words long enough to
 * be a blank matter. The mock has no language model; a language left out uses the English list.
 */
const words = (list: string): ReadonlySet<string> => new Set(list.trim().split(/\s+/));

export const FUNCTION_WORDS: Partial<Record<string, ReadonlySet<string>>> = {
  [CONTENT_LANGUAGES.EN]: words(`
    about after also been from have into just more that their them then there they this were what when
    will with would your
  `),
  [CONTENT_LANGUAGES.ES]: words(`
    ante bajo cabe contra desde durante entre hacia hasta mediante para según sobre tras como cuando
    donde adonde porque pues aunque sino mientras ellos ellas nosotros nosotras vosotros vosotras usted
    ustedes conmigo contigo consigo nuestro nuestra nuestros nuestras vuestro vuestra vuestros vuestras
    mismo misma mismos mismas este esta estos estas esto aquel aquella aquellos aquellas aquello esos
    esas algo alguien alguno alguna algunos algunas algún nada nadie ninguno ninguna ningún otro otra
    otros otras todo toda todos todas cada mucho mucha muchos muchas poco poca pocos pocas tanto tanta
    tantos tantas cual cuales quien quienes cuyo cuya cuyos cuyas cuánto cuánta cuántos cuántas cuál
    cuáles quién quiénes cómo dónde cuándo somos sois eres fuera fuimos fueron seré será serán sido
    siendo sería estoy estás está estamos están estaba estaban estado estar tengo tienes tiene tenemos
    tienen tenía tener hemos habéis había habían haya hayan
  `),
  [CONTENT_LANGUAGES.IT]: words(`
    dello della dell degli delle allo alla agli alle dallo dalla dagli dalle nello nella negli nelle
    sullo sulla sugli sulle contro dentro dopo durante fino fuori presso senza sopra sotto verso come
    quando dove perché perche anche anzi però quindi dunque mentre oppure ossia affinché sebbene benché
    loro essi esse egli ella nostro nostra nostri nostre vostro vostra vostri vostre tuoi miei suoi
    stesso stessa stessi stesse questo questa questi queste quello quella quelli quelle quel quei quegli
    qualche qualcosa qualcuno alcuno alcuna alcuni alcune ogni ognuno nessuno nessuna niente nulla altro
    altra altri altre tutto tutta tutti tutte molto molta molti molte poco poca pochi poche tanto tanta
    tanti tante quanto quanta quanti quante quale quali siamo siete sono essere stato stata stati state
    sarà saranno sarei sarebbe fosse erano avere abbiamo avete hanno aveva avevo avevano avrà avrebbe
    avuto abbia
  `),
  [CONTENT_LANGUAGES.PT]: words(`
    pelo pela pelos pelas numa numas nuns dela dele delas deles nela nele nelas neles desta deste destas
    destes dessa desse dessas desses daquela daquele nesta neste nessa nesse naquela naquele disso disto
    daquilo para como quando onde porque porquê pois embora enquanto então também contudo porém entre
    sobre após desde perante contra até você vocês eles elas nosso nossa nossos nossas vosso vossa minha
    minhas meus teus tuas suas comigo contigo conosco connosco mesmo mesma mesmos mesmas este esta estes
    estas isto esse essa esses essas isso aquele aquela aqueles aquelas aquilo algo alguém algum alguma
    alguns algumas nada ninguém nenhum nenhuma outro outra outros outras tudo todo toda todos todas cada
    muito muita muitos muitas pouco pouca poucos poucas tanto tanta tantos tantas qual quais quem quanto
    quanta quantos quantas cujo cuja somos eram fomos foram será serão seria sido sendo estou está
    estamos estão estava estavam estado estar tenho temos tinha tinham haja havia houve
  `),
  [CONTENT_LANGUAGES.RU]: words(`
    чтобы если когда пока потому поэтому хотя также тоже даже только лишь уже ещё еще вдруг будто словно
    перед через после около между против вместо кроме среди вокруг из-за из-под пред меня тебя него неё
    нее себя нами вами ними мной тобой собой ему нему ней нею этот эта это эти этого этой этому этим
    этом этих этими тот того той тому тем теми тех такой такая такое такие такого таких мой моя моё мое
    мои моего моей моих моим твой твоя твоё твои твоего твоей свой своя своё свое свои своего своей
    своих своим наш наша наше наши нашего нашей наших ваш ваша ваше ваши вашего вашей ваших весь всего
    всей всем всех всеми который которая которое которые которого которой которому которым котором
    которых которыми которую какую какой такую нашу вашу свою твою какая какое какие какого чего чему чем кого кому кем куда откуда зачем
    почему сколько столько быть был была было были будет будут буду будем будешь будете есть нет
    может можно очень
  `),
  [CONTENT_LANGUAGES.FR]: words(`
    avec sans sous dans chez vers entre depuis pendant avant après contre parmi selon envers jusque
    jusqu pour mais donc comme quand lorsque puisque parce quoique aussi ainsi alors cependant sinon
    elle elles nous vous leur leurs notre votre nôtre vôtre cette ceux celle celles celui cela ceci
    même mêmes quel quelle quels quelles lequel laquelle lesquels desquels auquel auxquels dont quoi
    comment pourquoi combien quelque quelques quelqu chaque chacun aucun aucune rien personne autre
    autres tout toute tous toutes beaucoup peu tant trop plus moins très être suis sommes êtes sont
    étais était étaient sera seront serait soit soient avoir avons avez avait avaient aura auront aurait
    ayant
  `),
  [CONTENT_LANGUAGES.DE]: words(`
    aber oder denn sondern weil dass daß wenn als ob obwohl während bevor nachdem damit sowie doch also
    auch noch schon nur sehr eine einen einem einer eines kein keine keinen keinem keiner mein meine
    meinen meinem meiner dein deine deinen deinem deiner sein seine seinen seinem seiner ihre ihren
    ihrem ihrer unser unsere unseren unserem euer eure euren dieser diese dieses diesen diesem jener
    jene jenes welche welcher welches welchen welchem jeder jede jedes jeden jedem alle allen aller
    alles viel viele wenig wenige etwas nichts jemand niemand mich dich sich euch ihnen einander über
    unter nach ohne gegen durch zwischen hinter neben seit außer wegen trotz beim vom zum zur wann
    warum wieso weshalb woher wohin bist sind seid waren warst gewesen wäre haben habe hast habt hatte
    hatten hätte werden wird werde wirst wurde wurden würde
  `),
};

/** Articles, pronouns and prepositions that lose their vowel and lean on the next word. */
export const ELIDED_PREFIXES: Partial<Record<string, ReadonlySet<string>>> = {
  [CONTENT_LANGUAGES.IT]: words(`
    l un d c m t s v n gl dell all dall nell sull coll quell quest bell buon sant tutt mezz com dov
    anch senz quand
  `),
  [CONTENT_LANGUAGES.FR]: words(`l d j m t s n c qu lorsqu puisqu quoiqu jusqu quelqu`),
};
