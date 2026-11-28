import Header from "@/widgets/header";

export default function LearnLayout({ children }: { children: React.ReactNode }) {
    return (
        <div className="min-h-screen bg-sheet">
            <Header />
            <main className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 sm:py-14">{children}</main>
        </div>
    );
}
