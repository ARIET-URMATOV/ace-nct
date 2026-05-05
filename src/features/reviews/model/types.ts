export interface IReviewFormData {
    name: string;
    email: string;
    role: string;
    rating: number;
    comment: string;
}

export interface IReviewPreviewProps {
    formData: IReviewFormData;
    onClose: () => void;
    onSubmit: () => void;
}