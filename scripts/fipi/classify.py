"""
Assigns every part 2 task of the ФИПИ bank its exam task number and, where one exists,
the Nidan task type it is modelled into.

    python3 scripts/fipi/classify.py data/fipi/bank.json data/fipi/part2.json

Rules match the wording of each ФИПИ prototype. A task that matches no rule keeps
task_type_id = null and is still stored as a reference.
"""
import json
import re
import sys
from collections import Counter

PART2 = "Развернутый ответ"

# (exam, task type, a regular expression on the statement), the first match wins.
RULES = [
    # ОГЭ 20
    ("oge", "oge20-expression", r"Найдите значение выражения"),
    ("oge", "oge20-system-proportional", r"Решите систему.*\{y\}\^\{2\}"),
    ("oge", "oge20-system-add", r"Решите систему.*\+y=.*-y="),
    ("oge", "oge20-system-substitute", r"Решите систему.*=y.*=y"),
    ("oge", "oge20-negative-fraction", r"неравенство \$\\dfrac\{- ?\d+\}"),
    ("oge", "oge20-common-root", r"неравенство.*<\\sqrt"),
    ("oge", "oge20-root-domain", r"уравнение.*\\sqrt"),
    ("oge", "oge20-square-equal", r"уравнение \$\{x\}\^\{4\} ?=\{\("),
    ("oge", "oge20-sum-squares", r"уравнение \$\{\(\{x\}\^\{2\}.*\)\}\^\{2\} ?\+\{\("),
    ("oge", "oge20-biquadratic", r"уравнение \$\{\(x ?[+-] ?\d+\)\}\^\{4\}"),
    ("oge", "oge20-reciprocal", r"уравнение \$\\dfrac\{1\}\{\{"),
    ("oge", "oge20-common-factor", r"уравнение \$(x|\(x ?- ?\d+\))\(\{x\}\^\{2\}"),
    ("oge", "oge20-grouping", r"уравнение \$\{x\}\^\{3\}"),
    # ОГЭ 21
    ("oge", "oge21-train", r"Поезд"),
    ("oge", "oge21-drying", r"Свежие фрукты"),
    ("oge", "oge21-river", r"Моторная лодка прошла против течения"),
    ("oge", "oge21-raft", r"плот"),
    ("oge", "oge21-race", r"пробег"),
    ("oge", "oge21-workers", r"рабочий"),
    ("oge", "oge21-pipes", r"труба"),
    ("oge", "oge21-return-stop", r"Велосипедист выехал"),
    ("oge", "oge21-ship", r"Теплоход"),
    ("oge", "oge21-mixtures", r"сосуда"),
    ("oge", "oge21-runners", r"бегуна"),
    ("oge", "oge21-barge", r"Баржа"),
    ("oge", "oge21-average", r"Первые \d+ км"),
    ("oge", "oge21-halves", r"Первую половину пути"),
    ("oge", "oge21-cars-halves", r"выехали два автомобиля"),
    ("oge", "oge21-meeting", r"навстречу друг другу"),
    # ОГЭ 22
    ("oge", "oge22-modulus-parabola", r"наибольшее число общих точек"),
    ("oge", "oge22-parabola-kx", r"\(\{x\}\^\{2\} ?\+ ?[\d,]+\)\(x ?[+-] ?1\)"),
    ("oge", "oge22-reciprocal-modulus", r"\|x\|.*kx|kx.*\|x\|"),
    ("oge", "oge22-hyperbola-kx", r"kx"),
    ("oge", "oge22-cancelled-modulus", r"\\cdot ?\|x\|\}\{x"),
    ("oge", "oge22-max", r"\\left\|\\dfrac\{x\}|\|\\dfrac\{x\}"),
    ("oge", "oge22-shifted-hyperbola", r"y=-? ?\d+ ?- ?\\dfrac\{x"),
    ("oge", "oge22-abs-parabolas", r"x\|x\||\|x\|\\cdot ?\(x"),
    ("oge", "oge22-parabola-modulus", r"\{x\}\^\{2\} ?[+-] ?\d*x ?- ?\d*\|x|y=\d*\|x ?[+-] ?\d+\| ?- ?\{x\}\^\{2\}"),
    ("oge", "oge22-parabola-hyperbola", r"cases.*\\dfrac\{\d+\}\{x\}"),
    ("oge", "oge22-broken-line", r"cases\}(?:[^\\]|\\(?!end))*\\\\(?:[^\\]|\\(?!end))*\\\\"),
    ("oge", "oge22-parabola-line", r"cases"),
    # ОГЭ 23 and 25
    ("oge", "oge23-rhombus-height", r"Высота \$AH\$ ромба"),
    ("oge", "oge23-parallel-segments", r"лежат на параллельных прямых"),
    ("oge", "oge23-altitude-circle", r"Окружность с диаметром \$BH\$"),
    ("oge", "oge23-trapezoid-bisectors", r"при боковой стороне"),
    ("oge", "oge23-parallel-to-bases", r"параллельная основаниям трапеции"),
    ("oge", "oge25-parallelogram-bisectors", r"Биссектрисы углов \$A\$ и \$B\$ параллелограмма"),
    ("oge", "oge23-parallelogram-bisector", r"Биссектриса угла \$A\$ параллелограмма"),
    ("oge", "oge23-trapezoid-angles", r"Найдите боковую сторону \$AB\$ трапеции"),
    ("oge", "oge23-leg-projection", r"к гипотенузе \$AC\$\. Найдите"),
    ("oge", "oge23-circle-two-vertices", r"Окружность пересекает стороны"),
    ("oge", "oge23-parallel-line", r"параллельная стороне \$AC\$"),
    ("oge", "oge23-rhombus-angles", r"Расстояние от точки пересечения диагоналей ромба"),
    ("oge", "oge23-centre-on-side", r"Окружность с центром на стороне"),
    ("oge", "oge23-law-of-sines", r"Углы \$B\$ и \$C\$ треугольника"),
    ("oge", "oge23-hypotenuse-height", r"высоту, проведённую к гипотенузе"),
    ("oge", "oge23-chords", r"являются хордами окружности"),
    ("oge", "oge25-inscribed-diagonals", r"вписан в окружность\. Диагонали"),
    ("oge", "oge25-bisector-altitude", r"делит высоту"),
    ("oge", "oge25-tangent-trapezoid", r"касается прямой \$AB\$ в точке \$E\$"),
    ("oge", "oge25-tangential-trapezoid", r"можно вписать окружность"),
    ("oge", "oge25-bisector-median", r"биссектриса \$BE\$ и медиана"),
    ("oge", "oge25-semicircle-orthocentre", r"полуокружность"),
    ("oge", "oge25-tangent-to-ray", r"касающейся луча"),
    ("oge", "oge25-tangent-circles", r"касаются внешним образом"),
    ("oge", "oge25-trapezoid-midlines", r"Углы при одном из оснований трапеции"),
    ("oge", "oge25-bisector-midpoint", r"проходит через середину стороны"),
    ("oge", "oge25-circumcentre-perpendicular", r"перпендикулярная прямой \$AO\$"),
    ("oge", "oge25-parallelogram-incentre", r"вписанной в треугольник \$ABC\$\. Расстояния"),
    ("oge", "oge25-circle-tangent-side", r"сумма углов при основании"),
    ("oge", "oge25-equidistant-midpoint", r"равноудалена от всех его вершин"),
    # ОГЭ 24
    ("oge", "oge24-trapezoid-similar", r"Докажите, что треугольники \$CBD\$ и \$BDA\$"),
    ("oge", "oge24-parallelogram-bisector", r"вдвое больше стороны"),
    ("oge", "oge24-obtuse-altitudes", r"с тупым углом"),
    ("oge", "oge24-altitudes-angles", r"В остроугольном треугольнике.*высоты"),
    ("oge", "oge24-equal-angles", r"В выпуклом четырёхугольнике"),
    ("oge", "oge24-bisectors-on-side", r"параллелограмма.*пересекаются в точке.*лежащей на стороне"),
    ("oge", "oge24-bisectors-equidistant", r"равноудалена от прямых"),
    ("oge", "oge24-line-through-centre", r"Через точку \$O\$ пересечения диагоналей параллелограмма"),
    ("oge", "oge24-inner-tangent", r"Внутренняя общая касательная"),
    ("oge", "oge24-intersecting-circles", r"Окружности с центрами.*пересекаются в точках"),
    ("oge", "oge24-midline-point", r"На средней линии трапеции"),
    ("oge", "oge24-point-in-parallelogram", r"Внутри параллелограмма"),
    ("oge", "oge24-trapezoid-midpoint", r"середина боковой стороны"),
    ("oge", "oge24-cyclic-extensions", r"продолжения сторон"),
    ("oge", "oge24-diagonal-triangles", r"диагонали пересекаются в точке.*площади треугольников"),
    # ЕГЭ 13
    ("ege", "ege13-power-over-root", r"\\sqrt\{-?\d+\\(sin|cos)"),
    ("ege", "ege13-log-domain", r"log.*\(\\(sin|cos) x\)"),
    ("ege", "ege13-exponent-trig", r"\^\{(\{)?\\(sin|cos)"),
    ("ege", "ege13-exponential", r"уравнение \$\{\d+\}\^\{x\}"),
    ("ege", "ege13-double-angle", r"Решите уравнение.*\\sin 2x"),
    ("ege", "ege13-quadratic-trig", r"Решите уравнение.*\\cos 2x"),
    # ЕГЭ 14
    ("ege", "ege14-cylinder", r"В цилиндре образующая"),
    ("ege", "ege14-pyramid", r"правильной четырёхугольной пирамиде"),
    ("ege", "ege14-box", r"прямоугольном параллелепипеде"),
    ("ege", "ege14-prism", r"правильной треугольной призме"),
    # ЕГЭ 15
    ("ege", "ege15-log-product", r"неравенство.*\|x\|"),
    ("ege", "ege15-variable-base", r"log \}_\{\("),
    ("ege", "ege15-log-quadratic", r"log \}_\{\d\}\^\{2\}\(.*\{x\}\^\{2\}"),
    ("ege", "ege15-exponential-grouping", r"неравенство \$\\dfrac\{\{\d+\}\^\{x\}"),
    # ЕГЭ 16
    ("ege", "ege16-pension", r"Пенсионный фонд"),
    ("ege", "ege16-two-stage", r"на другую одну и ту же величину"),
    ("ege", "ege16-interest-then-equal", r"долг остаётся равным|только проценты"),
    ("ege", "ege16-two-equal", r"платежи в \d+ и (в )?\d+ годах должны быть"),
    ("ege", "ege16-annuity", r"равными платежами"),
    ("ege", "ege16-percent-decrease", r"долг должен быть на \d+ ?% меньше"),
    ("ege", "ege16-monthly", r"15 декабря \d{4} года планируется взять кредит"),
    ("ege", "ege16-last-month", r"15-го декабря планируется"),
    ("ege", "ege16-differentiated", r"на одну и ту же сумму меньше долга на июль|долг уменьшался на одну и ту же сумму"),
    # ЕГЭ 17
    ("ege", "ege17-tangent-angle", r"касается сторон угла с вершиной"),
    ("ege", "ege17-isosceles-split", r"разбивает её на два равнобедренных"),
    ("ege", "ege17-orthocentre", r"угол \$A\$ равен \$1?20"),
    # ЕГЭ 18
    ("ege", "ege18-fraction", r"\\dfrac\{\d+\{x\}\^\{2\}-\{a\}\^\{2\}\}"),
    ("ege", "ege18-abs-parabola", r"\(x\+1\)\\cdot ?\| ?x\+1 ?\|"),
    ("ege", "ege18-exponential-abs", r"3\|a\|"),
    # ЕГЭ 19
    ("ege", "ege19-products", r"произведение любых двух"),
    ("ege", "ege19-coins", r"монет по 2 рубля и \d+ монет по 5"),
    ("ege", "ege19-stones", r"(камней|камня), каждый массой"),
    ("ege", "ege19-boxes", r"Есть три коробки"),
]

# Exam task numbers for statements that do not match a type yet: by codifier topic and wording.
def exam_number(task):
    topics, text = " ".join(task["topics"]), task["text"]
    if task["exam"] == "oge":
        if "Постройте график" in text:
            return 22
        if "3.3" in topics:
            return 21
        if re.search(r"(^|\s)7\.", topics):
            return 24 if "Докажите" in text else 23
        return 20
    if "2.10" in topics or "параметр" in text or re.search(r"значения \$?a", text):
        return 18
    if re.search(r"7\.[234]", topics):
        return 14
    if "7.1" in topics:
        return 17
    if "3.8" in topics or re.search(r"кредит|вклад|банк", text):
        return 16
    if "1.1" in topics and "а)" in text and "в)" in text:
        return 19
    if "неравенств" in text:
        return 15
    if "уравнени" in text:
        return 13
    return 19


def main(src, out):
    bank = json.load(open(src))
    part2 = [t for t in bank if t["answer_type"] == PART2]
    compiled = [(exam, type_id, re.compile(rx, re.S)) for exam, type_id, rx in RULES]
    for task in part2:
        flat = re.sub(r"\s+", " ", task["text"])
        match = next((type_id for exam, type_id, rx in compiled if exam == task["exam"] and rx.search(flat)), None)
        task["task_type_id"] = match
        task["exam_number"] = int(re.match(r"\w+?(\d+)", match).group(1)) if match else exam_number(task)
    json.dump(part2, open(out, "w"), ensure_ascii=False, indent=1)
    counts = Counter((t["exam"], t["task_type_id"] is not None) for t in part2)
    print(f"{len(part2)} part 2 tasks → {out}")
    for (exam, typed), n in sorted(counts.items()):
        print(f"  {exam}: {'with a task type' if typed else 'reference only'} — {n}")


if __name__ == "__main__":
    main(*(sys.argv[1:3] if len(sys.argv) > 2 else ("data/fipi/bank.json", "data/fipi/part2.json")))
