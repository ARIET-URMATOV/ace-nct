import katex from "katex";
import "katex/dist/katex.min.css";

/** Splits text into plain parts and $…$ formulas. */
const split = (text: string) => text.split(/(\$[^$]+\$)/g).filter(Boolean);

const render = (tex: string) =>
    katex.renderToString(tex, { throwOnError: false, output: "html", strict: "ignore" });

/** Text with inline LaTeX between $…$; line breaks are kept. Works on the server and the client. */
export const MathText = ({ text, className }: { text: string; className?: string }) => (
    <span className={`whitespace-pre-line ${className ?? ""}`}>
        {split(text).map((part, i) =>
            part.startsWith("$") && part.endsWith("$") && part.length > 2 ? (
                <span key={i} dangerouslySetInnerHTML={{ __html: render(part.slice(1, -1)) }} />
            ) : (
                <span key={i}>{part}</span>
            ),
        )}
    </span>
);
