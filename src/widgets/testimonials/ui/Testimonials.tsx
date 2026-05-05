import React from 'react';
import {
    Sparkles,
    ArrowRight,
    ChevronLeft,
    ChevronRight,
} from 'lucide-react';
import { Button } from "@nextui-org/react";
import { Divider } from "@nextui-org/react";
import { testimonials } from '../model/testimonials';
import { TestimonialCard } from './TestimonialCard';
import Badge from '@/shared/ui/badge';

const Testimonials = () => {
    const [startIndex, setStartIndex] = React.useState(0);
    const itemsPerPage = 3;
    const maxIndex = testimonials.length - itemsPerPage;

    const nextSlide = () => {
        setStartIndex(prev => Math.min(prev + 1, maxIndex));
    };

    const prevSlide = () => {
        setStartIndex(prev => Math.max(prev - 1, 0));
    };

    return (
        <section className="py-24 bg-white dark:bg-[#0A0A0F] overflow-hidden">
            <div className="max-w-[1280px] mx-auto px-4">
                <div className="text-center mb-12">
                    <Badge
                        icon={Sparkles}
                        title='Реальные результаты'
                    />

                    <h2 className="text-4xl md:text-5xl font-bold mb-4">
                        <span className="bg-gradient-to-r from-[#1C352D] to-[#3D8D7A] 
                                       bg-clip-text text-transparent">
                            Что говорят ученики
                        </span>
                    </h2>

                    <p className="text-lg text-gray-500 dark:text-gray-400 max-w-2xl mx-auto">
                        Уже 5000+ учеников выбрали системную подготовку вместо Telegram-каналов
                    </p>
                </div>

                <div className="flex justify-center items-center gap-8 mb-12">
                    <div className="text-center">
                        <div className="text-3xl font-bold text-[#1C352D] dark:text-[#4AB8A0]">1000+</div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">учеников</div>
                    </div>
                    <Divider orientation="vertical" className="h-8" />
                    <div className="text-center">
                        <div className="text-3xl font-bold text-[#3D8D7A] dark:text-[#4AB8A0]">4.8</div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">средний балл</div>
                    </div>
                    <Divider orientation="vertical" className="h-8" />
                    <div className="text-center">
                        <div className="text-3xl font-bold text-[#1C352D] dark:text-[#4AB8A0]">4+</div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">решенных тестов</div>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {testimonials.slice(startIndex, startIndex + itemsPerPage).map((testimonial, index) => (
                        <TestimonialCard
                            key={index}
                            name={testimonial.name}
                            role={testimonial.role}
                            content={testimonial.content}
                            rating={testimonial.rating}
                            image={testimonial.image}
                            gradientFrom={testimonial.gradientFrom}
                            gradientTo={testimonial.gradientTo}
                        />
                    ))}
                </div>

                {testimonials.length > itemsPerPage && (
                    <div className="flex justify-center items-center gap-4 mt-10">
                        <Button
                            isIconOnly
                            variant="light"
                            onPress={prevSlide}
                            isDisabled={startIndex === 0}
                            className="text-gray-600 dark:text-gray-400"
                        >
                            <ChevronLeft className="w-5 h-5" />
                        </Button>

                        <div className="flex gap-2">
                            {Array.from({ length: maxIndex + 1 }).map((_, i) => (
                                <button
                                    key={i}
                                    onClick={() => setStartIndex(i)}
                                    className={`h-2 rounded-full transition-all duration-300
                                              ${i === startIndex
                                            ? 'w-8 bg-gradient-to-r from-[#1C352D] to-[#3D8D7A]'
                                            : 'w-2 bg-gray-300 dark:bg-gray-600 hover:bg-[#3D8D7A]/50'
                                        }`}
                                    aria-label={`Перейти к отзыву ${i + 1}`}
                                />
                            ))}
                        </div>

                        <Button
                            isIconOnly
                            variant="light"
                            onPress={nextSlide}
                            isDisabled={startIndex === maxIndex}
                            className="text-gray-600 dark:text-gray-400"
                        >
                            <ChevronRight className="w-5 h-5" />
                        </Button>
                    </div>
                )}

                <div className="text-center mt-12">
                    <Button
                        size="lg"
                        className="bg-gradient-to-r from-[#1C352D] to-[#3D8D7A] text-white font-semibold
                                 hover:shadow-xl hover:shadow-[#3D8D7A]/30
                                 transform hover:-translate-y-0.5 transition-all"
                        endContent={<ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />}
                    >
                        Расскажи свою историю
                    </Button>

                    <p className="text-sm text-gray-400 dark:text-gray-500 mt-4">
                        Присоединяйся к сообществу успешных учеников
                    </p>
                </div>
            </div>

            <div className="max-w-[1280px] mx-auto px-4 mt-16">
                <Divider className="bg-gradient-to-r from-transparent via-[#1C352D]/20 to-transparent" />
            </div>
        </section>
    );
};

export default Testimonials;