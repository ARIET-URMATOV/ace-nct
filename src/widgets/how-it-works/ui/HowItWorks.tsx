import {
    MousePointerClick,
    Clock,
    BarChart3,
    Sparkles,
} from 'lucide-react';
import { steps } from '../model/steps';
import { StepCard } from './StepCard';
import Badge from '@/shared/ui/badge';



const HowItWorks = () => {
    return (
        <section className="relative py-32 overflow-hidden">
            {/* Grid bg  */}
            <div className="absolute inset-0 bg-gradient-to-br from-[#1C352D]/5 to-[#3D8D7A]/5 
                          dark:from-[#1C352D]/10 dark:to-[#3D8D7A]/10">
                <div className="absolute inset-0 opacity-20">
                    <svg className="w-full h-full">
                        <defs>
                            <pattern id="grid" x="0" y="0" width="50" height="50" patternUnits="userSpaceOnUse">
                                <path d="M 50 0 L 0 0 0 50" fill="none" stroke="currentColor" strokeWidth="0.5"
                                    className="text-[#1C352D] dark:text-[#3D8D7A]" />
                            </pattern>
                        </defs>
                        <rect x="0" y="0" width="100%" height="100%" fill="url(#grid)" />
                    </svg>
                </div>
            </div>

            <div className="relative max-w-[1280px] mx-auto px-4">
                <div className="text-center mb-20">
                    <Badge icon={Sparkles} title='Простой путь к цели' />

                    <h2 className="text-5xl md:text-6xl font-bold mb-6 relative">
                        <span className="relative inline-block">
                            <span className="bg-gradient-to-r from-[#1C352D] to-[#3D8D7A] 
                                           bg-clip-text text-transparent">
                                Как это работает
                            </span>
                        </span>
                    </h2>

                    <p className="text-xl text-gray-500 dark:text-gray-400 max-w-2xl mx-auto">
                        Три шага, которые приведут тебя к высоким баллам на НЦТ
                    </p>
                </div>

                <div className="relative">
                    <div className="relative bg-white/80 dark:bg-secondary-dark 
                                  backdrop-blur-xl rounded-3xl p-8 lg:p-12
                                  border border-[#1C352D]/10 dark:border-divider
                                  shadow-2xl shadow-[#1C352D]/5 dark:shadow-[#3D8D7A]/10">



                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12 relative">
                            {steps.map((step) => (
                                <StepCard
                                    key={step.number}
                                    number={step.number}
                                    title={step.title}
                                    description={step.description}
                                    icon={step.icon}
                                />
                            ))}
                        </div>
                    </div>
                </div>
            </div>

        </section>
    );
};

export default HowItWorks;