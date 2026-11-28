import type { Grade } from "../model/types";

// Rank names and numbering are always in English, in every language: Shodan, Nidan, Sandan; 1-Dan, 2-Dan, 3-Dan.

export const grades: Grade[] = [
    {
        id: "shodan",
        rank: { ru: "1-Dan", ky: "1-Dan" },
        title: { ru: "Shodan", ky: "Shodan" },
        exams: { ru: "Олимпиада, ОРТ", ky: "Олимпиада, ЖРТ" },
        description: {
            ru: "Олимпиадные задачи районного уровня для 10–11 классов и задачи в формате основного теста ОРТ.",
            ky: "10–11-класстар үчүн райондук деңгээлдеги олимпиадалык маселелер жана ЖРТнын негизги тестинин форматындагы маселелер.",
        },
        available: true,
    },
    {
        id: "nidan",
        rank: { ru: "2-Dan", ky: "2-Dan" },
        title: { ru: "Nidan", ky: "Nidan" },
        exams: { ru: "ОГЭ, ЕГЭ (ФИПИ)", ky: "ОГЭ, ЕГЭ (ФИПИ)" },
        description: {
            ru: "Задачи с развёрнутым ответом из второй части ОГЭ и ЕГЭ — те, что отделяют высокий балл от максимального.",
            ky: "ОГЭ жана ЕГЭнин экинчи бөлүгүнөн толук жооп талап кылган маселелер — жогорку баллды максималдуудан бөлүп турган маселелер.",
        },
        available: true,
    },
    {
        id: "sandan",
        rank: { ru: "3-Dan", ky: "3-Dan" },
        title: { ru: "Sandan", ky: "Sandan" },
        exams: { ru: "Олимпиадный уровень", ky: "Олимпиадалык деңгээл" },
        description: { ru: "В разработке.", ky: "Иштелип чыгууда." },
        available: false,
    },
];
