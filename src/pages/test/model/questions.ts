import { useTranslations } from "next-intl";

  const t = useTranslations('HomePage');

const nct9nthClass = [
    {
        id: Date.now(),
        question: t('questions.nct9nthClass.question'),
        // need answers to this question
        answers: [
            {
                isTrue:false,
                text:""
            },
            {
                isTrue:false,
                text:""
            },
            {
                isTrue:false,
                text:""
            },
        ]
    }
]

class nct11nthClass {
    chemistry = []
    langEnglish = []
    langRussian = []
    algebra = []
    biology = [
        {
            id: Date.now(),
            question: "Жасалма тандоо адам аркылуу жүргүзүлөт?",
            answers: [
                {}, {}, {}
            ]
        }
    ]

}


export { } 