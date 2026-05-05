import { Button } from '@nextui-org/react';
import IMainButtonProps from '../model/types';
import Link from 'next/link';

const MainButton = ({ text, endDecor: Icon, handleClick, toPath }: IMainButtonProps) => {
    return (
        <Link href={toPath}>
            <Button
                size="lg"
                color="success"
                className="bg-gradient-to-r from-[#1C352D] to-[#3D8D7A] text-white font-semibold
                                         hover:shadow-xl hover:shadow-[#3D8D7A]/30
                                         transform hover:-translate-y-0.5 transition-all"
                endContent={Icon ? <Icon className="w-4 h-4" /> : false}
                onPress={handleClick}
            >
                {text}
            </Button >
        </Link >
    );
};

export default MainButton;