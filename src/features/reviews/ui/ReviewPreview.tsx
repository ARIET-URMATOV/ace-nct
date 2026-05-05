import { Avatar, Button, Card, CardBody, Chip, ModalBody, ModalContent, ModalFooter, ModalHeader } from "@heroui/react";
import { CheckCircle, Mail } from "lucide-react";
import { IReviewPreviewProps } from "../model/types";
import { StarRating } from "./StarRating";

export const ReviewPreview = ({ formData, onClose, onSubmit }: IReviewPreviewProps) => {
    return (
        <ModalContent>
            {(onCloseModal) => (
                <>
                    <ModalHeader className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                            <CheckCircle className="w-5 h-5 text-success" />
                            <span className="text-foreground">Предпросмотр отзыва</span>
                        </div>
                    </ModalHeader>
                    <ModalBody>
                        <Card className="border border-divider">
                            <CardBody className="p-6">
                                <div className="flex items-start justify-between mb-4">
                                    <div className="flex items-center gap-3">
                                        <Avatar
                                            name={formData.name}
                                            size="lg"
                                            className="bg-gradient-to-br from-[#1C352D] to-[#3D8D7A] text-white"
                                        />
                                        <div>
                                            <h4 className="font-semibold text-foreground">
                                                {formData.name || 'Имя не указано'}
                                            </h4>
                                            <p className="text-sm text-default-500">
                                                {formData.role || 'Ученик'}
                                            </p>
                                        </div>
                                    </div>
                                    <StarRating rating={formData.rating} readonly />
                                </div>

                                <p className="text-foreground text-lg leading-relaxed">
                                    "{formData.comment || 'Комментарий не указан'}"
                                </p>

                                {formData.email && (
                                    <Chip
                                        size="sm"
                                        variant="flat"
                                        color="success"
                                        className="mt-4"
                                        startContent={<Mail className="w-3 h-3" />}
                                    >
                                        {formData.email}
                                    </Chip>
                                )}
                            </CardBody>
                        </Card>

                        <p className="text-sm text-default-400 mt-4">
                            После отправки отзыв появится на сайте после модерации
                        </p>
                    </ModalBody>
                    <ModalFooter>
                        <Button variant="light" onPress={onCloseModal}>
                            Отмена
                        </Button>
                        <Button
                            color="success"
                            className="bg-gradient-to-r from-[#1C352D] to-[#3D8D7A] text-white"
                            onPress={() => {
                                onSubmit();
                                onCloseModal();
                            }}
                        >
                            Отправить отзыв
                        </Button>
                    </ModalFooter>
                </>
            )}
        </ModalContent>
    );
};