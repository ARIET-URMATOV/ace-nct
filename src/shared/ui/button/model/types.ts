import { ElementType } from "react";

export default interface IMainButtonProps {
    text: string,
    endDecor?: ElementType | undefined,
    handleClick?: () => void,
    toPath: string
}
