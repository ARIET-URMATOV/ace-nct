import { Avatar } from "@nextui-org/react";
import { Card, CardBody } from "@nextui-org/react";
import {
    Quote,
    Star,
} from 'lucide-react';
import ITestimonialProps from "../model/types";

export const TestimonialCard = ({ name, role, content, rating, image, gradientFrom, gradientTo }: ITestimonialProps) => {
    return (
        <Card className="group h-full border border-gray-100 dark:border-gray-800 
                       bg-white dark:bg-[#1E1E2E] shadow-sm hover:shadow-xl 
                       transition-all duration-300 hover:-translate-y-1">
            <CardBody className="p-6">
                <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${gradientFrom} ${gradientTo} 
                              opacity-5 rounded-bl-[100px] rounded-tr-2xl -z-10
                              group-hover:opacity-10 transition-opacity`}></div>

                <Quote className="absolute bottom-4 right-4 w-16 h-16 
                                 text-gray-200 dark:text-gray-800 
                                 group-hover:text-[#3D8D7A]/20 transition-colors" />

                <div className="flex items-center gap-1 mb-4">
                    {[...Array(5)].map((_, i) => (
                        <Star
                            key={i}
                            className={`w-4 h-4 ${i < rating
                                ? 'text-yellow-400 fill-yellow-400'
                                : 'text-gray-200 dark:text-gray-700'
                                }`}
                        />
                    ))}
                </div>

                {/* Текст отзыва */}
                <p className="text-gray-600 dark:text-gray-300 text-base leading-relaxed mb-6">
                    {content}
                </p>

                {/* Автор */}
                <div className="flex items-center gap-3">
                    <Avatar
                        src={image}
                        name={name}
                        size="md"
                        className={`ring-2 ring-offset-2 ring-offset-white dark:ring-offset-[#1E1E2E]
                                 transition-all duration-300 group-hover:scale-110
                                 bg-gradient-to-br ${gradientFrom} ${gradientTo}`}
                    />
                    <div>
                        <h4 className="font-semibold text-gray-800 dark:text-gray-200 
                                     group-hover:text-[#1C352D] dark:group-hover:text-[#4AB8A0]
                                     transition-colors">
                            {name}
                        </h4>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                            {role}
                        </p>
                    </div>
                </div>
            </CardBody>
        </Card>
    );
};
