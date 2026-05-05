import { Star } from "lucide-react";

export const StarRating = ({ rating, setRating, readonly = false }: {
    rating: number;
    setRating?: (rating: number) => void;
    readonly?: boolean;
}) => {
    return (
        <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
                <button
                    key={star}
                    type="button"
                    onClick={() => !readonly && setRating?.(star)}
                    disabled={readonly}
                    className={`${!readonly && 'cursor-pointer hover:scale-110 transition-transform'}`}
                >
                    <Star
                        className={`w-6 h-6 ${star <= rating
                            ? 'text-yellow-400 fill-yellow-400'
                            : 'text-gray-300 dark:text-gray-600'
                            } ${!readonly && 'hover:text-yellow-400'}`}
                    />
                </button>
            ))}
        </div>
    );
};
