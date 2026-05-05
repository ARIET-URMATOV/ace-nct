"use client"
import { useState, useEffect, useRef } from "react";
import { Progress, RadioGroup, Radio } from "@heroui/react";
import {
    Clock,
    HelpCircle,
    ChevronLeft,
    ChevronRight,
    Flag,
    CheckCircle2,
    Menu,
    X,
    ArrowLeft
} from 'lucide-react';
import Link from "next/link";
import "@/app/styles/globals.css"

const Test = () => {
    const [currentQuestion, setCurrentQuestion] = useState(12);
    const [selectedAnswer, setSelectedAnswer] = useState<string>("");
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [timeLeft, setTimeLeft] = useState(1470); // 24:30 в секундах
    const sidebarRef = useRef<HTMLDivElement>(null);
    const menuButtonRef = useRef<HTMLButtonElement>(null);

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    // Таймер
    useEffect(() => {
        const timer = setInterval(() => {
            setTimeLeft(prev => Math.max(0, prev - 1));
        }, 1000);
        return () => clearInterval(timer);
    }, []);

    // Закрытие сайдбара по клику вне
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (sidebarRef.current && !sidebarRef.current.contains(event.target as Node) &&
                menuButtonRef.current && !menuButtonRef.current.contains(event.target as Node)) {
                setIsSidebarOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Блокировка скролла при открытом сайдбаре
    useEffect(() => {
        if (isSidebarOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }
        return () => {
            document.body.style.overflow = 'unset';
        };
    }, [isSidebarOpen]);

    const totalQuestions = 30;
    const progress = (currentQuestion / totalQuestions) * 100;
    const answeredQuestions = 11;

    const answerOptions = [
        { value: "1", label: "f'(x) = 3x² + 4x - 5" },
        { value: "2", label: "f'(x) = 3x² + 4x + 5" },
        { value: "3", label: "f'(x) = 3x² + 4x - 3" },
        { value: "4", label: "f'(x) = 3x² + 4x + 3" }
    ];

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-[#0A0A0F]">
            <div className="sticky top-0 z-30 bg-white/80 dark:bg-[#0A0A0F]/80 backdrop-blur-xl border-b border-gray-200 dark:border-gray-800">
                <div className="max-w-[1280px] mx-auto px-4 py-3">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <Link
                                href="/"
                                className="p-2 -ml-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors lg:hidden"
                                aria-label="Назад к тестам"
                            >
                                <ArrowLeft className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                            </Link>
                            <Link
                                href="/"
                                className="hidden lg:flex items-center gap-2 text-gray-500 hover:text-[#1C352D] dark:text-gray-400 dark:hover:text-[#3D8D7A] transition-colors"
                            >
                                <ChevronLeft className="w-4 h-4" />
                                <span className="text-sm">Выйти из теста</span>
                            </Link>
                            <div className="hidden sm:block">
                                <h2 className="text-sm font-medium text-gray-900 dark:text-gray-100">Математика, 11 класс</h2>
                                <p className="text-xs text-gray-500 dark:text-gray-400">Производная и её применение</p>
                            </div>
                        </div>

                        {/* Центр - прогресс на десктопе */}
                        <div className="hidden md:flex items-center gap-4 flex-1 max-w-md mx-4">
                            <div className="flex-1">
                                <Progress
                                    size="md"
                                    aria-label="Test progress"
                                    value={progress}
                                    classNames={{
                                        indicator: "bg-gradient-to-r from-[#1C352D] to-[#3D8D7A]",
                                        track: "bg-gray-100 dark:bg-gray-800"
                                    }}
                                />
                            </div>
                            <span className="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                                {currentQuestion}/{totalQuestions}
                            </span>
                        </div>

                        {/* Правая часть */}
                        <div className="flex items-center gap-2">
                            {/* Таймер */}
                            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg
                                ${timeLeft < 300
                                    ? 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400'
                                    : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'}`}>
                                <Clock className="w-4 h-4" />
                                <span className="text-sm font-medium tabular-nums">{formatTime(timeLeft)}</span>
                            </div>

                            {/* Кнопки действий */}
                            <button className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                                <Flag className="w-4 h-4 text-gray-500" />
                            </button>
                            <button className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                                <HelpCircle className="w-4 h-4 text-gray-500" />
                            </button>

                            {/* Кнопка меню для мобилок */}
                            <button
                                ref={menuButtonRef}
                                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                                className="lg:hidden p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                                aria-label="Открыть навигацию"
                            >
                                {isSidebarOpen ? (
                                    <X className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                                ) : (
                                    <Menu className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Мобильный прогресс */}
                    <div className="md:hidden mt-3">
                        <div className="flex items-center justify-between mb-1.5">
                            <span className="text-xs text-gray-500 dark:text-gray-400">Прогресс</span>
                            <span className="text-xs text-gray-500 dark:text-gray-400">{currentQuestion}/{totalQuestions}</span>
                        </div>
                        <Progress
                            aria-label="Test progress"
                            size="sm"
                            value={progress}
                            classNames={{
                                indicator: "bg-gradient-to-r from-[#1C352D] to-[#3D8D7A]",
                                track: "bg-gray-100 dark:bg-gray-800"
                            }}
                        />
                    </div>
                </div>
            </div>

            {/* Основной контент */}
            <div className="max-w-[1280px] mx-auto px-4 py-6 lg:py-8">
                <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">
                    {/* Левая часть - вопрос */}
                    <div className="flex-1 min-w-0">
                        {/* Информация о предмете для мобилок */}
                        <div className="sm:hidden mb-4">
                            <h1 className="text-lg font-medium text-gray-900 dark:text-gray-100">Математика, 11 класс</h1>
                            <p className="text-sm text-gray-500 dark:text-gray-400">Тема: Производная и её применение</p>
                        </div>

                        {/* Номер вопроса */}
                        <div className="flex items-center gap-3 mb-4">
                            <span className="text-xs font-medium text-gray-400 uppercase tracking-wider">
                                Вопрос {currentQuestion} из {totalQuestions}
                            </span>
                            <div className="h-px flex-1 bg-gray-200 dark:bg-gray-800"></div>
                        </div>

                        {/* Текст вопроса */}
                        <div className="mb-6">
                            <p className="text-lg sm:text-xl md:text-2xl text-gray-900 dark:text-gray-100 leading-relaxed">
                                Найдите производную функции f(x) = x³ + 2x² - 5x + 3
                            </p>
                        </div>

                        {/* RadioGroup с вариантами ответов */}
                        <RadioGroup
                            value={selectedAnswer}
                            onValueChange={setSelectedAnswer}
                            className="mb-6"
                            color="default"
                        >
                            {answerOptions.map((option) => (
                                <Radio
                                    key={option.value}
                                    value={option.value}
                                    classNames={{
                                        base: "mb-2 w-full p-4 rounded-xl border-2 border-gray-200 dark:border-gray-800 max-w-full hover:border-[#1C352D]/30 dark:hover:border-[#3D8D7A]/30 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-all duration-200",
                                        label: "w-full text-sm sm:text-base text-gray-700 dark:text-gray-300",
                                        wrapper: "group-data-[selected=true]:border-[#1C352D] group-data-[selected=true]:bg-gray-100 dark:group-data-[selected=true]:border-[#3D8D7A] dark:group-data-[selected=true]:bg-[#3D8D7A]",
                                    }}
                                >
                                    {option.label}
                                </Radio>
                            ))}
                        </RadioGroup>

                        {/* Кнопки навигации */}
                        <div className="flex flex-col sm:flex-row items-center gap-3 pt-4 border-t border-gray-200 dark:border-gray-800">
                            <button
                                onClick={() => setCurrentQuestion(prev => Math.max(1, prev - 1))}
                                disabled={currentQuestion === 1}
                                className="w-full sm:w-auto order-2 sm:order-1 px-6 py-3 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                            >
                                <ChevronLeft className="w-4 h-4" />
                                <span className="text-sm">Предыдущий</span>
                            </button>

                            <button className="w-full sm:w-auto order-1 sm:order-2 px-8 py-3 bg-gradient-to-r from-[#1C352D] to-[#3D8D7A] text-white rounded-xl text-sm font-medium hover:shadow-lg hover:shadow-[#3D8D7A]/30 transform hover:-translate-y-0.5 transition-all duration-300 flex items-center justify-center gap-2">
                                <span>Следующий вопрос</span>
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                    </div>

                    {/* Правая часть - навигация (десктоп) */}
                    <div className="hidden lg:block lg:w-80">
                        <div className="sticky top-24 bg-white dark:bg-[#1E1E2E] rounded-2xl p-6 border border-gray-200 dark:border-gray-800">
                            <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-4">
                                Навигация по вопросам
                            </h3>

                            <div className="grid grid-cols-5 gap-2 mb-6">
                                {Array.from({ length: totalQuestions }).map((_, i) => {
                                    const questionNum = i + 1;
                                    const isCurrent = questionNum === currentQuestion;
                                    const isAnswered = questionNum <= answeredQuestions;

                                    return (
                                        <button
                                            key={i}
                                            onClick={() => setCurrentQuestion(questionNum)}
                                            className={`w-full aspect-square rounded-lg text-xs font-medium transition-all duration-200
                                                ${isCurrent
                                                    ? 'bg-gradient-to-r from-[#1C352D] to-[#3D8D7A] text-white shadow-md scale-105'
                                                    : isAnswered
                                                        ? 'bg-[#1C352D]/10 dark:bg-[#3D8D7A]/20 text-gray-700 dark:text-gray-300 hover:bg-[#1C352D]/20 dark:hover:bg-[#3D8D7A]/30'
                                                        : 'bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700'
                                                }`}
                                            aria-label={`Вопрос ${questionNum}`}
                                            aria-current={isCurrent ? 'true' : undefined}
                                        >
                                            {questionNum}
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Легенда */}
                            <div className="space-y-2 pt-4 border-t border-gray-200 dark:border-gray-800">
                                <div className="flex items-center justify-between text-xs">
                                    <div className="flex items-center gap-2">
                                        <div className="w-3 h-3 rounded-full bg-[#1C352D]/20 dark:bg-[#3D8D7A]/30"></div>
                                        <span className="text-gray-500">Отвечено</span>
                                    </div>
                                    <span className="text-gray-900 dark:text-gray-100 font-medium">{answeredQuestions}</span>
                                </div>
                                <div className="flex items-center justify-between text-xs">
                                    <div className="flex items-center gap-2">
                                        <div className="w-3 h-3 rounded-full border border-gray-300 dark:border-gray-600"></div>
                                        <span className="text-gray-500">Не отвечено</span>
                                    </div>
                                    <span className="text-gray-900 dark:text-gray-100 font-medium">{totalQuestions - answeredQuestions}</span>
                                </div>
                                <div className="flex items-center justify-between text-xs mt-2 pt-2 border-t border-gray-200 dark:border-gray-800">
                                    <div className="flex items-center gap-2">
                                        <CheckCircle2 className="w-3 h-3 text-[#3D8D7A]" />
                                        <span className="text-gray-500">Текущий</span>
                                    </div>
                                    <span className="text-gray-900 dark:text-gray-100 font-medium">{currentQuestion}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Мобильный сайдбар */}
            <div
                ref={sidebarRef}
                className={`fixed inset-y-0 right-0 w-full max-w-sm bg-white dark:bg-[#0A0A0F] shadow-2xl transform transition-transform duration-300 ease-in-out z-40 lg:hidden ${isSidebarOpen ? 'translate-x-0' : 'translate-x-full'
                    }`}
            >
                <div className="h-full overflow-y-auto p-6">
                    {/* Заголовок сайдбара */}
                    <div className="flex items-center justify-between mb-6">
                        <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">
                            Навигация
                        </h3>
                        <button
                            onClick={() => setIsSidebarOpen(false)}
                            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                            aria-label="Закрыть"
                        >
                            <X className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                        </button>
                    </div>

                    {/* Прогресс */}
                    <div className="mb-6">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-sm text-gray-500 dark:text-gray-400">Прогресс</span>
                            <span className="text-sm font-medium text-gray-900 dark:text-gray-100">{currentQuestion}/{totalQuestions}</span>
                        </div>
                        <Progress
                            aria-label="Test progress"
                            value={progress}
                            classNames={{
                                indicator: "bg-gradient-to-r from-[#1C352D] to-[#3D8D7A]",
                                track: "bg-gray-100 dark:bg-gray-800"
                            }}
                        />
                    </div>

                    {/* Сетка вопросов */}
                    <div className="grid grid-cols-5 gap-2 mb-6">
                        {Array.from({ length: totalQuestions }).map((_, i) => {
                            const questionNum = i + 1;
                            const isCurrent = questionNum === currentQuestion;
                            const isAnswered = questionNum <= answeredQuestions;

                            return (
                                <button
                                    key={i}
                                    onClick={() => {
                                        setCurrentQuestion(questionNum);
                                        setIsSidebarOpen(false);
                                    }}
                                    className={`w-full aspect-square rounded-lg text-xs font-medium transition-all duration-200
                                        ${isCurrent
                                            ? 'bg-gradient-to-r from-[#1C352D] to-[#3D8D7A] text-white shadow-md'
                                            : isAnswered
                                                ? 'bg-[#1C352D]/10 dark:bg-[#3D8D7A]/20 text-gray-700 dark:text-gray-300'
                                                : 'bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 border border-gray-200 dark:border-gray-700'
                                        }`}
                                >
                                    {questionNum}
                                </button>
                            );
                        })}
                    </div>

                    {/* Легенда */}
                    <div className="space-y-3">
                        <div className="flex items-center gap-3">
                            <div className="w-4 h-4 rounded-full bg-[#1C352D]/20 dark:bg-[#3D8D7A]/30"></div>
                            <span className="text-sm text-gray-600 dark:text-gray-300">Отвечено ({answeredQuestions})</span>
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="w-4 h-4 rounded-full border-2 border-gray-300 dark:border-gray-600"></div>
                            <span className="text-sm text-gray-600 dark:text-gray-300">Не отвечено ({totalQuestions - answeredQuestions})</span>
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="w-4 h-4 rounded-full bg-gradient-to-r from-[#1C352D] to-[#3D8D7A]"></div>
                            <span className="text-sm text-gray-600 dark:text-gray-300">Текущий вопрос ({currentQuestion})</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Оверлей для мобильного сайдбара */}
            {isSidebarOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-30 lg:hidden"
                    onClick={() => setIsSidebarOpen(false)}
                />
            )}
        </div>
    );
};

export default Test;