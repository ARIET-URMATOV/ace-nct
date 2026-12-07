import { getGrades, getTaskTypes, type GradeId, type Localized } from "@/entities/content";
import { categories } from "@/entities/content/data/categories";
import { plural } from "@/shared/lib/plural";
import { getLocalize, L } from "@/shared/lib/text";
import { Section } from "@/shared/ui/Section";

/** What each rank is about, beyond the task list that is counted from the content. */
const rankDetails: Record<GradeId, { what: Localized; learn?: Localized[]; ready: Localized[]; status?: Localized }> = {
    shodan: {
        what: L(
            "Первый уровень мастерства: задачи районной олимпиады для 10–11 классов и задачи в формате основного теста ОРТ.",
            "Чеберчиликтин биринчи деңгээли: 10–11-класстар үчүн райондук олимпиаданын маселелери жана ЖРТнын негизги тестинин форматындагы маселелер.",
        ),
        ready: [
            L("ОРТ, основной тест по математике: сравнение величин и задачи с выбором ответа", "ЖРТ, математика боюнча негизги тест: чоңдуктарды салыштыруу жана жооп тандоочу маселелер"),
            L("НЦТ по математике для 9 и 11 классов", "9 жана 11-класстар үчүн математика боюнча НЦТ"),
            L("Районный этап математической олимпиады", "Математикалык олимпиаданын райондук этабы"),
        ],
    },
    nidan: {
        what: L(
            "Второй уровень: самые трудные задачи выпускных экзаменов — те, что отделяют высокий балл от максимального.",
            "Экинчи деңгээл: бүтүрүү экзамендеринин эң оор маселелери — жогорку баллды максималдуудан бөлүп турган маселелер.",
        ),
        learn: [
            L("Уравнения и системы повышенной сложности", "Татаалдыгы жогорулатылган теңдемелер жана системалар"),
            L("Текстовые задачи с составлением уравнения", "Теңдеме түзүү менен чыгарылуучу тексттик маселелер"),
            L("Функции и графики с параметром", "Параметри бар функциялар жана графиктер"),
            L("Геометрия с развёрнутым решением", "Толук чыгарылыштуу геометрия"),
        ],
        ready: [
            L("ОГЭ, часть 2 (задания 20–25)", "ОГЭ, 2-бөлүк (20–25-тапшырмалар)"),
            L("ЕГЭ профильного уровня, часть 2 (задания 13–19)", "Профилдик деңгээлдеги ЕГЭ, 2-бөлүк (13–19-тапшырмалар)"),
            L("Предметный тест ОРТ по математике", "Математика боюнча ЖРТнын предметтик тести"),
        ],
        status: L("Готовы все задания второй части ОГЭ (20–25) и основные типы задач второй части ЕГЭ (13–19); редкие задачи ЕГЭ добавляются.", "ОГЭнин экинчи бөлүгүнүн бардык тапшырмалары (20–25) жана ЕГЭнин экинчи бөлүгүнүн негизги маселе түрлөрү (13–19) даяр; ЕГЭнин сейрек маселелери кошулууда."),
    },
    sandan: {
        what: L(
            "Третий уровень: олимпиадная математика областного и республиканского этапов.",
            "Үчүнчү деңгээл: облустук жана республикалык этаптардын олимпиадалык математикасы.",
        ),
        learn: [
            L("Нестандартные идеи и строгие доказательства", "Стандарттык эмес идеялар жана так далилдөөлөр"),
            L("Оценка и пример: «больше нельзя, и вот как достичь»", "Баалоо жана мисал: «мындан көп болбойт, жана мына кантип жетүүгө болот»"),
            L("Инварианты, принцип Дирихле, раскраски", "Инварианттар, Дирихле принциби, боёолор"),
        ],
        ready: [
            L("Областной и республиканский этапы математической олимпиады", "Математикалык олимпиаданын облустук жана республикалык этаптары"),
        ],
        status: L("Готовы 11 типов олимпиадных задач: делимость и остатки, инварианты, принцип Дирихле, раскраски, оценка и пример, комбинаторика. Новые типы добавляются.", "Олимпиадалык маселелердин 11 түрү даяр: бөлүнүүчүлүк жана калдыктар, инварианттар, Дирихле принциби, боёолор, баалоо жана мисал, комбинаторика. Жаңы түрлөр кошулууда."),
    },
};

const text = {
    title: L("Система рангов", "Рангдар системасы"),
    lead: L(
        "Как в боевых искусствах: сначала основа, затем три ранга мастерства. Названия рангов всегда пишутся так: Shodan, Nidan, Sandan.",
        "Согуш өнөрлөрүндөгүдөй: адегенде негиз, андан кийин чеберчиликтин үч рангы. Рангдардын аттары дайыма ушундай жазылат: Shodan, Nidan, Sandan.",
    ),
    foundation: L(
        "Перед рангами идёт курс «Основа»: дроби, проценты, степени, уравнения. Он закладывает базу, на которую опираются все ранги.",
        "Рангдардын алдында «Негиз» курсу турат: бөлчөктөр, пайыздар, даражалар, теңдемелер. Ал бардык рангдар таянган базаны түзөт.",
    ),
    learn: L("Чему вы научитесь", "Эмнени үйрөнөсүз"),
    ready: L("К чему будете готовы", "Эмнеге даяр болосуз"),
    rulesTitle: L("Правила получения ранга", "Ранг алуунун эрежелери"),
    rules: [
        L("Каждый ранг состоит из типов задач. У каждого типа — задача из банка и бесконечные варианты с теми же идеями.", "Ар бир ранг маселелердин түрлөрүнөн турат. Ар бир түрдүн банктагы маселеси жана ошол эле идеялар менен чексиз варианттары бар."),
        L("Тип задач считается освоенным, когда вы уверенно и без подсказок решаете его варианты: уровень «Освоено».", "Маселенин түрү анын варианттарын ишенимдүү жана кеңешсиз чыгарганда өздөштүрүлгөн деп эсептелет: «Өздөштүрүлдү» деңгээли."),
        L("Ранг получен, когда освоены все типы задач этого ранга. Ответы наугад и с подсказками не засчитываются как освоение.", "Ушул рангдын бардык маселе түрлөрү өздөштүрүлгөндө ранг алынат. Болжолдоп жана кеңеш менен берилген жооптор өздөштүрүү катары эсептелбейт."),
        L("Ошибки возвращаются на повторение через 1, 3 и 7 дней, поэтому ранг держится, только пока знания не забыты.", "Каталар 1, 3 жана 7 күндөн кийин кайталоого кайтып келет, ошондуктан ранг билим унутулбаганча гана сакталат."),
    ],
};

/** Landing section: the three ranks, what each teaches and which exams it prepares for. */
const DanSystem = async () => {
    const l = await getLocalize();
    const locale = l.locale;

    return (
        <Section id="ranks" title={l(text.title)} lead={l(text.lead)} tinted>
            <p className="border-l-2 border-gold pl-4 leading-relaxed text-graphite max-w-3xl">{l(text.foundation)}</p>

            <ol className="mt-8 grid gap-px bg-rule border border-rule lg:grid-cols-3">
                {getGrades().map((grade) => {
                    const details = rankDetails[grade.id];
                    const types = getTaskTypes("math", grade.id);
                    // For an available rank, the topics are counted from the real task list.
                    const counted = categories
                        .map((c) => ({ name: c.name, count: types.filter((t) => t.category === c.id).length }))
                        .filter((c) => c.count > 0);
                    const learn = types.length > 0
                        ? counted.map((c) => `${l(c.name)} — ${c.count} ${locale === "ky" ? "маселе" : plural(c.count, ["задача", "задачи", "задач"])}`)
                        : (details.learn ?? []).map(l);

                    return (
                        <li key={grade.id} className="bg-sheet p-6 flex flex-col">
                            <p className="text-sm font-semibold text-gold">{l(grade.rank)}</p>
                            <h3 className="mt-1 font-serif text-3xl font-semibold text-graphite">{l(grade.title)}</h3>
                            <p className="mt-3 leading-relaxed text-graphite">{l(details.what)}</p>

                            <h4 className="mt-6 text-sm font-semibold text-graphite">{l(text.learn)}</h4>
                            <ul className="mt-2 space-y-1.5 text-pencil">
                                {learn.map((item) => (
                                    <li key={item} className="flex gap-2"><span className="text-pen" aria-hidden="true">—</span><span>{item}</span></li>
                                ))}
                            </ul>

                            <h4 className="mt-6 text-sm font-semibold text-graphite">{l(text.ready)}</h4>
                            <ul className="mt-2 space-y-1.5 text-pencil">
                                {details.ready.map((item) => (
                                    <li key={l(item)} className="flex gap-2"><span className="text-pen" aria-hidden="true">—</span><span>{l(item)}</span></li>
                                ))}
                            </ul>

                            {details.status && <p className="mt-6 pt-4 border-t border-rule text-sm text-pencil">{l(details.status)}</p>}
                        </li>
                    );
                })}
            </ol>

            <div className="mt-10 max-w-3xl">
                <h3 className="font-semibold text-graphite">{l(text.rulesTitle)}</h3>
                <ol className="mt-3 space-y-2 list-decimal pl-5 leading-relaxed text-pencil marker:text-gold marker:font-semibold">
                    {text.rules.map((rule) => <li key={rule.ru}>{l(rule)}</li>)}
                </ol>
            </div>
        </Section>
    );
};

export default DanSystem;
