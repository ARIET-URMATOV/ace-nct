import { useState } from 'react';
import { Sparkles, Send, User, Mail } from 'lucide-react';
import {
    Card,
    CardHeader,
    CardBody,
    CardFooter,
    Input,
    Textarea,
    Avatar,
    Modal,
    ModalContent,
    ModalHeader,
    ModalBody,
    ModalFooter,
    useDisclosure,
} from "@nextui-org/react";

import MainButton from '@/shared/ui/button';
import Badge from '@/shared/ui/badge';
import { IReviewFormData } from '../model/types';
import { ReviewPreview } from './ReviewPreview';
import { StarRating } from './StarRating';

const ReviewForm = () => {
    const { isOpen, onOpen, onOpenChange } = useDisclosure();
    const [showToast, setShowToast] = useState(false);

    const [formData, setFormData] = useState<IReviewFormData>({
        name: '',
        email: '',
        role: '',
        rating: 5,
        comment: ''
    });

    const [errors, setErrors] = useState<Partial<IReviewFormData>>({});

    const validateForm = () => {
        const newErrors: Partial<IReviewFormData> = {};
        if (!formData.name.trim()) newErrors.name = 'Имя обязательно';
        if (!formData.comment.trim()) newErrors.comment = 'Комментарий обязателен';
        if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
            newErrors.email = 'Введите корректный email';
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = () => {
        if (validateForm()) onOpen();
    };

    const handleConfirmSubmit = (onClose: () => void) => {
        console.log('Отправка:', formData);
        setShowToast(true);
        setFormData({ name: '', email: '', role: '', rating: 5, comment: '' });
        setErrors({});
        onClose(); // Закрываем модалку через коллбэк
        setTimeout(() => setShowToast(false), 3000);
    };

    return (
        <section className="py-24 dark:bg-dark overflow-hidden">
            <div className="max-w-[1280px] mx-auto px-4">
                <div className="text-center mb-12">
                    <Badge title="Поделись опытом" icon={Sparkles} />
                    <h2 className="text-4xl md:text-5xl font-bold mb-4">
                        <span className="bg-gradient-to-r from-[#1C352D] to-[#3D8D7A] bg-clip-text text-transparent">
                            Оставь свой отзыв
                        </span>
                    </h2>
                    <p className="text-lg text-default-500 max-w-2xl mx-auto">
                        Твой опыт поможет другим ученикам
                    </p>
                </div>

                <div className="max-w-3xl mx-auto">
                    <Card className="dark:bg-secondary-dark border border-divider shadow-xl">
                        <CardHeader className="flex gap-3 px-6 pt-6">
                            <Avatar
                                icon={<User className="w-5 h-5" />}
                                classNames={{
                                    base: "bg-gradient-to-br from-[#1C352D] to-[#3D8D7A]",
                                    icon: "text-white"
                                }}
                            />
                            <div className="flex flex-col">
                                <p className="font-semibold">Новая история успеха</p>
                                <p className="text-small text-default-500">Расскажи о своём опыте</p>
                            </div>
                        </CardHeader>
                        <CardBody className="gap-6 px-6 py-4">
                            <div>
                                <label className="text-sm font-medium mb-2 block">Оценка</label>
                                <StarRating rating={formData.rating} setRating={(rating) => setFormData({ ...formData, rating })} />
                            </div>
                            <div className="h-px bg-divider" />
                            <Input
                                label="Имя"
                                value={formData.name}
                                onValueChange={(val) => setFormData({ ...formData, name: val })}
                                isInvalid={!!errors.name}
                                errorMessage={errors.name}
                                startContent={<User className="w-4 h-4 text-default-400" />}
                                isRequired
                            />
                            <Input
                                label="Роль / Класс"
                                value={formData.role}
                                onValueChange={(val) => setFormData({ ...formData, role: val })}
                                startContent={<User className="w-4 h-4 text-default-400" />}
                            />
                            <Input
                                type="email"
                                label="Email"
                                value={formData.email}
                                onValueChange={(val) => setFormData({ ...formData, email: val })}
                                isInvalid={!!errors.email}
                                errorMessage={errors.email}
                                startContent={<Mail className="w-4 h-4 text-default-400" />}
                            />
                            <Textarea
                                label="Отзыв"
                                value={formData.comment}
                                onValueChange={(val) => setFormData({ ...formData, comment: val })}
                                isInvalid={!!errors.comment}
                                errorMessage={errors.comment}
                                minRows={4}
                                isRequired
                            />
                        </CardBody>
                        <CardFooter className="flex justify-between items-center px-6 pb-6">
                            <p className="text-xs text-default-400">Публикация после модерации</p>
                            <MainButton text="Отправить отзыв" toPath="/" handleClick={handleSubmit} endDecor={Send} />
                        </CardFooter>
                    </Card>
                </div>
            </div>

            <Modal isOpen={isOpen} onOpenChange={onOpenChange}>
                <ModalContent>
                    {(onClose) => (
                        <>
                            <ModalHeader>Подтверждение</ModalHeader>
                            <ModalBody>
                                <ReviewPreview
                                    formData={formData}
                                    onClose={onClose}
                                    onSubmit={() => handleConfirmSubmit(onClose)}
                                />
                            </ModalBody>
                            <ModalFooter />
                        </>
                    )}
                </ModalContent>
            </Modal>

            {showToast && (
                <div className="fixed bottom-4 right-4 bg-default-100 px-4 py-2 rounded-xl shadow-md border border-divider z-50">
                    Отзыв отправлен
                </div>
            )}
        </section>
    );
};

export default ReviewForm;