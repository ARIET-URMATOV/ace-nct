// src/components/LanguageSwitcher.tsx
import React, { useState } from 'react';
import { Globe, ChevronDown, Check } from 'lucide-react';
import { Button, Dropdown, DropdownTrigger, DropdownMenu, DropdownItem } from "@nextui-org/react";
import getRequestConfig from '@/i18n/request';


interface Language {
    code: string;
    label: string;
    flag: string;
}

const languages: Language[] = [
    { code: 'RU', label: 'Русский', flag: '🇷🇺' },
    { code: 'EN', label: 'English', flag: '🇬🇧' },
    { code: 'KG', label: 'Кыргызча', flag: '🇰🇬' }
];
// const { locale } = getRequestConfig()
const handleChange = () => {

}

const LanguageSwitcher = () => {
    const [selectedLanguage, setSelectedLanguage] = useState<Language>(languages[0]);

    return (
        <div className="z-50">
            <Dropdown placement="bottom-end">
                <DropdownTrigger>
                    <Button
                        variant="bordered"
                        className="min-w-[120px] h-12 px-4 
                                 bg-white/80 dark:bg-[#1E1E2E]/80 
                                 backdrop-blur-xl backdrop-saturate-150
                                 border-2 border-[#1C352D]/20 dark:border-[#3D8D7A]/20
                                 hover:border-[#1C352D] dark:hover:border-[#3D8D7A]
                                 shadow-lg hover:shadow-xl
                                 transition-all duration-300"
                        startContent={
                            <div className="flex items-center gap-2">
                                <Globe className="w-5 h-5 text-[#1C352D] dark:text-[#3D8D7A]" />
                                <span className="text-xl">{selectedLanguage.flag}</span>
                            </div>
                        }
                        endContent={
                            <ChevronDown className="w-4 h-4 text-gray-500 dark:text-gray-400 
                                                  transition-transform duration-300 group-data-[open=true]:rotate-180" />
                        }
                    >
                        <span className="font-medium text-gray-700 dark:text-gray-200">
                            {selectedLanguage.code}
                        </span>
                    </Button>
                </DropdownTrigger>

                <DropdownMenu
                    aria-label="Language selection"
                    className="min-w-[180px] p-2 
                             bg-white/95 dark:bg-[#1E1E2E]/95 
                             backdrop-blur-xl backdrop-saturate-150
                             border border-gray-200 dark:border-gray-800
                             rounded-xl shadow-2xl"
                    itemClasses={{
                        base: [
                            "px-4 py-3 rounded-lg",
                            "text-gray-700 dark:text-gray-200",
                            "data-[hover=true]:bg-[#1C352D]/10 dark:data-[hover=true]:bg-[#3D8D7A]/20",
                            "data-[hover=true]:text-[#1C352D] dark:data-[hover=true]:text-[#3D8D7A]",
                            "transition-colors duration-200",
                        ].join(" "),
                    }}
                >
                    {languages.map((lang) => (
                        <DropdownItem
                            key={lang.code}
                            onChange={handleChange}
                            onClick={() => setSelectedLanguage(lang)}
                            startContent={
                                <span className="text-xl mr-2">{lang.flag}</span>
                            }
                            endContent={
                                selectedLanguage.code === lang.code && (
                                    <Check className="w-4 h-4 text-[#3D8D7A]" />
                                )
                            }
                            className={`${selectedLanguage.code === lang.code
                                ? 'bg-[#1C352D]/5 dark:bg-[#3D8D7A]/10 font-medium'
                                : ''}`}
                        >
                            <div className="flex items-center justify-between w-full">
                                <span>{lang.label}</span>
                                <span className="text-xs text-gray-400 dark:text-gray-500 ml-2">
                                    {lang.code}
                                </span>
                            </div>
                        </DropdownItem>
                    ))}
                </DropdownMenu>
            </Dropdown>
        </div>
    );
};

// // Альтернативный вариант с компактным дизайном
// export const CompactLanguageSwitcher = () => {
//     const [selectedLanguage, setSelectedLanguage] = useState<Language>(languages[0]);

//     return (
//         <div className="fixed top-6 right-6 z-50">
//             <Dropdown placement="bottom-end">
//                 <DropdownTrigger>
//                     <Button
//                         isIconOnly
//                         className="w-12 h-12 
//                                  bg-white/80 dark:bg-[#1E1E2E]/80 
//                                  backdrop-blur-xl backdrop-saturate-150
//                                  border-2 border-[#1C352D]/20 dark:border-[#3D8D7A]/20
//                                  hover:border-[#1C352D] dark:hover:border-[#3D8D7A]
//                                  shadow-lg hover:shadow-xl
//                                  transition-all duration-300
//                                  text-2xl"
//                     >
//                         {selectedLanguage.flag}
//                     </Button>
//                 </DropdownTrigger>

//                 <DropdownMenu
//                     aria-label="Language selection"
//                     className="min-w-[160px] p-2 
//                              bg-white/95 dark:bg-[#1E1E2E]/95 
//                              backdrop-blur-xl backdrop-saturate-150
//                              border border-gray-200 dark:border-gray-800
//                              rounded-xl shadow-2xl"
//                 >
//                     {languages.map((lang) => (
//                         <DropdownItem
//                             key={lang.code}
//                             onClick={() => setSelectedLanguage(lang)}
//                             startContent={
//                                 <span className="text-xl mr-2">{lang.flag}</span>
//                             }
//                             className={`${selectedLanguage.code === lang.code
//                                 ? 'bg-[#1C352D]/5 dark:bg-[#3D8D7A]/10'
//                                 : ''}`}
//                         >
//                             <span className="font-medium">{lang.label}</span>
//                         </DropdownItem>
//                     ))}
//                 </DropdownMenu>
//             </Dropdown>
//         </div>
//     );
// };

// // Вариант с горизонтальными кнопками
// export const HorizontalLanguageSwitcher = () => {
//     const [selectedLanguage, setSelectedLanguage] = useState<Language>(languages[0]);

//     return (
//         <div className="fixed top-6 right-6 z-50">
//             <div className="flex items-center gap-1 p-1 
//                           bg-white/80 dark:bg-[#1E1E2E]/80 
//                           backdrop-blur-xl backdrop-saturate-150
//                           border border-gray-200 dark:border-gray-800
//                           rounded-xl shadow-lg">
//                 {languages.map((lang) => (
//                     <button
//                         key={lang.code}
//                         onClick={() => setSelectedLanguage(lang)}
//                         className={`px-4 py-2 rounded-lg flex items-center gap-2
//                                  transition-all duration-200
//                                  ${selectedLanguage.code === lang.code
//                                 ? 'bg-[#1C352D] dark:bg-[#3D8D7A] text-white shadow-md'
//                                 : 'text-gray-600 dark:text-gray-400 hover:text-[#1C352D] dark:hover:text-[#3D8D7A] hover:bg-[#1C352D]/5 dark:hover:bg-[#3D8D7A]/10'
//                             }`}
//                     >
//                         <span className="text-lg">{lang.flag}</span>
//                         <span className="text-sm font-medium">{lang.code}</span>
//                     </button>
//                 ))}
//             </div>
//         </div>
//     );
// };

export default LanguageSwitcher;