"use client"
import { useMemo } from "react";
import { useRouter } from "next/navigation";
import {
    Background,
    BackgroundVariant,
    Controls,
    Handle,
    Position,
    ReactFlow,
    type Edge,
    type Node,
    type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/base.css";
import { getSkillDepth, getSkillsForSubject } from "@/entities/content";
import { masteryLabels } from "@/entities/progress/ui/MasteryBadge";
import { useLocalize } from "@/shared/hooks/useLocalize";
import { L } from "@/shared/lib/bilingual";
import { getSkillMastery, type MasteryLevel } from "@/entities/progress";
import { useProgress } from "@/entities/progress/store/progressStore";

const NODE_W = 228;
const NODE_H = 64;
const GAP_X = 36;
const ROW_H = 120;

type TopicNode = Node<{ title: string; score: number; level: MasteryLevel; levelName: string }, "topic">;

/** One topic on the roadmap: title, mastery bar, level. */
const TopicCard = ({ data }: NodeProps<TopicNode>) => (
    <div
        className={`w-[228px] h-[64px] flex flex-col justify-center gap-1.5 px-3 border bg-sheet cursor-pointer hover:border-graphite ${
            data.level === "mastered" ? "border-pen" : "border-rule"
        }`}
    >
        <Handle type="target" position={Position.Top} className="!opacity-0 !pointer-events-none" />
        <span className="text-sm font-semibold text-graphite leading-tight truncate">{data.title}</span>
        <span className="flex items-center gap-2">
            <span className="flex-1 h-1 bg-rule overflow-hidden">
                <span className="block h-full bg-pen" style={{ width: `${Math.round(data.score * 100)}%` }} />
            </span>
            <span className="text-[11px] text-pencil whitespace-nowrap">{data.levelName}</span>
        </span>
        <Handle type="source" position={Position.Bottom} className="!opacity-0 !pointer-events-none" />
    </div>
);

const nodeTypes = { topic: TopicCard };
const MAX_PER_ROW = 3;

/** The course as an interactive top-down map: base topics on top, each topic below the ones it rests on. */
export const Roadmap = ({ subjectId }: { subjectId: string }) => {
    const progress = useProgress();
    const l = useLocalize();
    const router = useRouter();

    const { nodes, edges } = useMemo(() => {
        const skills = getSkillsForSubject(subjectId);
        const levels: string[][] = [];
        for (const s of skills) (levels[getSkillDepth(s)] ??= []).push(s.id);
        // A level wider than MAX_PER_ROW wraps onto more rows, so the map still fits without shrinking the text.
        // Topics that others rest on go to the last of those rows, next to the level below, so links stay short.
        const hasDependants = new Set(skills.flatMap((s) => s.prerequisites));
        const rows = levels.flatMap((level) => {
            const ordered = [...level.filter((id) => !hasDependants.has(id)), ...level.filter((id) => hasDependants.has(id))];
            const count = Math.ceil(ordered.length / MAX_PER_ROW);
            const first = ordered.length - (count - 1) * MAX_PER_ROW;
            return Array.from({ length: count }, (_, i) => (i === 0 ? ordered.slice(0, first) : ordered.slice(first + (i - 1) * MAX_PER_ROW, first + i * MAX_PER_ROW)));
        });
        const widest = Math.max(...rows.map((r) => r.length));

        const nodes: TopicNode[] = [];
        rows.forEach((row, depth) => {
            const offset = ((widest - row.length) * (NODE_W + GAP_X)) / 2;
            row.forEach((id, i) => {
                const skill = skills.find((s) => s.id === id)!;
                const mastery = getSkillMastery(progress.attempts, id);
                nodes.push({
                    id,
                    type: "topic",
                    position: { x: offset + i * (NODE_W + GAP_X), y: depth * ROW_H },
                    data: { title: l(skill.title), score: mastery.score, level: mastery.level, levelName: l(masteryLabels[mastery.level]) },
                    width: NODE_W,
                    height: NODE_H,
                });
            });
        });

        const levelOf = new Map(nodes.map((n) => [n.id, n.data.level]));
        const edges: Edge[] = skills.flatMap((s) =>
            s.prerequisites.map((p) => {
                const done = levelOf.get(p) === "mastered" || levelOf.get(p) === "solid";
                return {
                    id: `${p}>${s.id}`,
                    source: p,
                    target: s.id,
                    style: { stroke: done ? "var(--pen)" : "var(--pencil)", strokeWidth: done ? 2 : 1.25 },
                };
            }),
        );

        return { nodes, edges };
    }, [subjectId, progress.attempts, l]);

    return (
        <div className="h-[460px] sm:h-[520px] border border-rule bg-sheet">
            <ReactFlow
                nodes={nodes}
                edges={edges}
                nodeTypes={nodeTypes}
                onNodeClick={(_, node) => router.push(`/practice/${node.id}`)}
                nodesDraggable={false}
                nodesConnectable={false}
                elementsSelectable={false}
                zoomOnScroll={false}
                preventScrolling={false}
                minZoom={0.4}
                maxZoom={1.5}
                fitView
                fitViewOptions={{ padding: 0.15, minZoom: 0.8 }}
                aria-label={l(L("Карта курса", "Курстун картасы"))}
            >
                <Background variant={BackgroundVariant.Dots} gap={20} size={1.5} color="var(--rule)" />
                <Controls showInteractive={false} position="bottom-right" />
            </ReactFlow>
        </div>
    );
};
