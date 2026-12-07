"""
Parses the downloaded ФИПИ pages into JSON: the statement with formulas as LaTeX,
codifier topics, answer type and image links.

    python3 scripts/fipi/parse.py data/fipi/raw data/fipi/bank.json

Needs beautifulsoup4 (pip install beautifulsoup4).
"""
import glob
import json
import re
import sys

from bs4 import BeautifulSoup, NavigableString, Tag

OPS = {
    "\u2212": "-", "\u00b7": "\\cdot ", "\u22c5": "\\cdot ", "\u00d7": "\\times ", "\u2264": "\\le ", "\u2265": "\\ge ",
    "\u2260": "\\ne ", "\u221e": "\\infty ", "\u2192": "\\to ", "\u2208": "\\in ", "\u03c0": "\\pi ", "\u00b0": "^\\circ ",
    "\u2220": "\\angle ", "\u25b3": "\\triangle ", "\u2061": "", "\u2062": "", "\u2009": " ", "\u00a0": " ", "\u200b": "",
    "\u2229": "\\cap ", "\u222a": "\\cup ", "\u22a5": "\\perp ", "\u2225": "\\parallel ", "\u03b1": "\\alpha ",
    "\u03b2": "\\beta ", "\u03b3": "\\gamma ", "\u03c6": "\\varphi ",
}
FUNCTIONS = {"sin", "cos", "tg", "ctg", "log", "ln", "lg", "arcsin", "arccos", "arctg", "tan", "cot"}


def tx(s):
    return "".join(OPS.get(c, c) for c in s)


def name(el):
    return el.name.split(":")[-1] if isinstance(el, Tag) else ""


def children(el):
    return [k for k in el.children if not (isinstance(k, NavigableString) and not k.strip())]


def math(el):
    """MathML to LaTeX."""
    if isinstance(el, NavigableString):
        return tx(str(el).strip())
    n = name(el)
    kids = children(el)
    c = lambda i: math(kids[i]) if i < len(kids) else ""
    everything = lambda: "".join(math(k) for k in kids)
    if n in ("math", "semantics", "mrow", "mstyle", "mpadded", "mphantom", "menclose"):
        return everything()
    if n in ("annotation", "annotation-xml"):
        return ""
    if n in ("mi", "mn", "mo", "mtext", "ms"):
        t = tx(el.get_text())
        if n == "mi" and t in FUNCTIONS:
            return {"tg": "\\operatorname{tg} ", "ctg": "\\operatorname{ctg} ", "arctg": "\\operatorname{arctg} "}.get(t, f"\\{t} ")
        if n == "mtext" and t.strip():
            return "\\text{" + t + "}"
        return t
    if n == "mfrac":
        return "\\dfrac{%s}{%s}" % (c(0), c(1))
    if n == "msup":
        return "{%s}^{%s}" % (c(0), c(1))
    if n == "msub":
        return "{%s}_{%s}" % (c(0), c(1))
    if n == "msubsup":
        return "{%s}_{%s}^{%s}" % (c(0), c(1), c(2))
    if n == "msqrt":
        return "\\sqrt{%s}" % everything()
    if n == "mroot":
        return "\\sqrt[%s]{%s}" % (c(1), c(0))
    if n == "mover":
        accent = c(1)
        if accent in ("\\to ", "\u20d7"):
            return "\\vec{%s}" % c(0)
        if accent in ("\u00af", "_", "\u203e"):
            return "\\overline{%s}" % c(0)
        if accent in ("\u2322", "\u25e0"):
            return "\\overset{\\frown}{%s}" % c(0)
        return "\\overset{%s}{%s}" % (accent, c(0))
    if n == "munder":
        return "\\underset{%s}{%s}" % (c(1), c(0))
    if n == "munderover":
        return "%s_{%s}^{%s}" % (c(0), c(1), c(2))
    if n == "mfenced":
        o, cl = el.get("open", "("), el.get("close", ")")
        o, cl = {"{": "\\{"}.get(o, o), {"}": "\\}"}.get(cl, cl)
        sep = el.get("separators", ",")
        return "\\left%s %s \\right%s" % (o or ".", sep[:1].join(math(k) for k in kids), cl or ".")
    if n == "mtable":
        rows = [k for k in kids if name(k) in ("mtr", "mlabeledtr")]
        # ФИПИ writes a system as one row of column tables: transpose it into rows.
        if len(rows) == 1:
            columns = []
            for cell in [k for k in children(rows[0]) if name(k) == "mtd"]:
                inner = cell.find(lambda t: isinstance(t, Tag) and name(t) == "mtable")
                if inner is None:
                    columns = None
                    break
                columns.append([math(r) for r in children(inner) if name(r) in ("mtr", "mlabeledtr")])
            if columns and len({len(col) for col in columns}) == 1:
                lines = [" ".join(col[i] for col in columns) for i in range(len(columns[0]))]
                return "\\begin{cases}" + "\\\\".join(lines) + "\\end{cases}"
        return "\\begin{cases}" + "\\\\".join(math(k) for k in rows) + "\\end{cases}"
    if n in ("mtr", "mlabeledtr"):
        return " & ".join(math(k) for k in kids)
    if n == "mtd":
        return everything()
    if n == "mspace":
        return " "
    return everything()


def text_of(node, images):
    out = []
    for el in node.children:
        if isinstance(el, NavigableString):
            out.append(str(el))
            continue
        if not isinstance(el, Tag):
            continue
        n = name(el)
        if n == "math":
            formula = math(el)
            # A system written as \left\{ \begin{cases}…\end{cases} \right. is just cases.
            formula = re.sub(r"\\left\\\{\s*(\\begin\{cases\}.*\\end\{cases\})\s*\\right\.", r"\1", formula)
            out.append("$" + re.sub(r"\s+", " ", formula).strip() + "$")
            continue
        if n == "script":
            images += re.findall(r"""ShowPicture\w*\(['"]([^'"]+)['"]""", el.get_text())
            continue
        if n == "img":
            images.append(el.get("src", ""))
            continue
        if n in ("p", "div", "br", "tr", "li"):
            out.append("\n")
        out.append(text_of(el, images))
    return "".join(out)


def clean(body):
    body = re.sub(r'xml:namespace prefix = \w+ ns = "[^"]*" /', "", body)
    body = body.replace("\\text{\u200b}", "").replace("\u200b", "")
    body = re.sub(r"[ \t\u00a0]+", " ", body)
    return re.sub(r"\n\s*\n+", "\n", body).strip()


def main(raw_dir, out_path):
    tasks, seen = [], set()
    for exam in ("ege", "oge"):
        for path in sorted(glob.glob(f"{raw_dir}/{exam}_*.html")):
            soup = BeautifulSoup(open(path, "rb").read().decode("cp1251", "replace"), "html.parser")
            for q in soup.find_all("div", class_="qblock"):
                qid = q.get("id", "")[1:]
                if (exam, qid) in seen:
                    continue
                seen.add((exam, qid))
                info = soup.find("div", id="i" + qid)
                cell = q.find("td", class_="cell_0")
                images = []
                body = clean(text_of(cell, images)) if cell else ""
                topics = [d.get_text(" ", strip=True) for d in info.select("td.param-row div")] if info else []
                answer_type = ""
                if info:
                    for tr in info.find_all("tr"):
                        tds = tr.find_all("td")
                        if len(tds) == 2 and "Тип ответа" in tds[0].get_text():
                            answer_type = tds[1].get_text(strip=True)
                host = "oge" if exam == "oge" else "ege"
                tasks.append({
                    "exam": exam,
                    "id": qid,
                    "topics": topics,
                    "answer_type": answer_type,
                    "text": body,
                    "images": [f"https://{host}.fipi.ru/{src.lstrip('./')}" for src in images],
                })
    json.dump(tasks, open(out_path, "w"), ensure_ascii=False, indent=1)
    print(f"{len(tasks)} tasks → {out_path}")


if __name__ == "__main__":
    main(*(sys.argv[1:3] if len(sys.argv) > 2 else ("data/fipi/raw", "data/fipi/bank.json")))
