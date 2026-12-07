import type { Localized, TaskType } from "../../model/types";
import type { CategoryId } from "../../data/categories";
import { ege, nidanType, oge, type ExamRef, type Generator } from "./common";
import { ege13 } from "./ege13";
import { ege14 } from "./ege14";
import { ege15 } from "./ege15";
import { ege16 } from "./ege16";
import { ege17 } from "./ege17";
import { ege18 } from "./ege18";
import { ege19 } from "./ege19";
import { oge20 } from "./oge20";
import { oge21 } from "./oge21";
import { oge22 } from "./oge22";
import { oge23 } from "./oge23";
import { oge24 } from "./oge24";
import { oge25 } from "./oge25";

type Group = Record<string, { title: Localized; make: Generator }>;

/** The task types of one exam task, in the order the ФИПИ bank lists their prototypes. */
const fromGroup = (group: Group, exam: ExamRef, category: CategoryId) =>
    Object.entries(group).map(([id, { title, make }]) => nidanType(id, exam, category, title, make));

/** Nidan (2-Dan): part 2 of ОГЭ and of ЕГЭ профильного уровня. */
export const nidanTasks: TaskType[] = [
    ...fromGroup(oge20, oge(20), "algebra"),
    ...fromGroup(oge21, oge(21), "word"),
    ...fromGroup(oge22, oge(22), "functions"),
    ...fromGroup(oge23, oge(23), "geometry"),
    ...fromGroup(oge24, oge(24), "proofs"),
    ...fromGroup(oge25, oge(25), "geometry"),
    ...fromGroup(ege13, ege(13), "trigonometry"),
    ...fromGroup(ege14, ege(14), "geometry"),
    ...fromGroup(ege15, ege(15), "algebra"),
    ...fromGroup(ege16, ege(16), "word"),
    ...fromGroup(ege17, ege(17), "geometry"),
    ...fromGroup(ege18, ege(18), "functions"),
    ...fromGroup(ege19, ege(19), "numbers"),
];
