import { IStepCardProps } from "../model/types";

export const StepCard = ({ number, title, description, icon: Icon }: IStepCardProps) => {
    return (
        <div className="relative flex-1 group">
            <div className="relative flex items-start gap-4">
                <div className="relative">
                    <div className={`relative w-16 h-16 rounded-2xl bg-gradient-to-br bg-[#1C352D]
                                  flex items-center justify-center text-white shadow-xl
                                  transition-all duration-500
                                  before:absolute before:inset-0 before:rounded-2xl 
                                  before:bg-gradient-to-br before:from-white/20 before:to-transparent
                                  before:opacity-0 group-hover:before:opacity-100 before:transition-opacity
                                  after:absolute after:inset-0 after:rounded-2xl after:blur-md
                                  after:bg-gradient-to-br after:from-[#1C352D]/20 after:to-[#3D8D7A]/20
                                  after:-z-10 after:opacity-0 group-hover:after:opacity-100 after:transition-opacity`}>
                        <Icon />
                    </div>

                    <div className="absolute -top-3 -right-3 w-8 h-8 rounded-full 
                                  bg-gradient-to-r from-[#1C352D] to-[#3D8D7A]
                                  flex items-center justify-center text-white text-sm font-bold
                                  border-2 border-white dark:border-[#1E1E2E]
                                  shadow-lg transform group-hover:scale-110 transition-transform">
                        {number}
                    </div>
                </div>

                {/* Правая часть с текстом */}
                <div className="flex-1 pt-2">
                    <h3 className="text-xl font-bold text-gray-800 dark:text-gray-200 
                                 group-hover:text-[#1C352D] dark:group-hover:text-[#4AB8A0]
                                 transition-colors duration-300 mb-2">
                        {title}
                    </h3>
                    <p className="text-gray-500 dark:text-gray-400 text-sm leading-relaxed">
                        {description}
                    </p>

                    <div className="mt-4 h-1 w-0 group-hover:w-full 
                                  bg-gradient-to-r from-[#1C352D] to-[#3D8D7A] 
                                  rounded-full transition-all duration-700 delay-300"></div>
                </div>
            </div>
        </div>
    );
};