import type { ReactNode } from "react";

interface ISectionProps {
    id?: string;
    title: string;
    lead?: ReactNode;
    /** Tinted background to separate neighbouring sections. */
    tinted?: boolean;
    children: ReactNode;
}

/** Landing section: heading in a narrow left column, content on the right, hairline rule on top. */
export const Section = ({ id, title, lead, tinted, children }: ISectionProps) => (
    <section id={id} className={`border-t border-rule scroll-mt-4 ${tinted ? "bg-paper" : ""}`}>
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16 sm:py-20 grid gap-10 lg:grid-cols-[300px_1fr] lg:gap-16">
            <div>
                <h2 className="font-serif text-3xl sm:text-[34px] leading-[1.15] font-semibold text-graphite">{title}</h2>
                {lead && <p className="mt-4 leading-relaxed text-pencil">{lead}</p>}
            </div>
            <div className="min-w-0">{children}</div>
        </div>
    </section>
);
