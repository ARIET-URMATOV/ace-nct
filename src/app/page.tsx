import Footer from "@/widgets/footer";
import Header from "@/widgets/header"
import Hero from "@/widgets/hero";
import HowItWorks from "@/widgets/how-it-works/HowItWorks";
import DanSystem from "@/widgets/dan-system/DanSystem";
import QuestionAnatomy from "@/widgets/question-anatomy/QuestionAnatomy";
import SkillGraph from "@/widgets/skill-graph/SkillGraph";
import Comparison from "@/widgets/comparison/Comparison";
import Exams from "@/widgets/exams/Exams";
import PopularSubjects from "@/widgets/pop-subjects/PopularSubjects";
import Faq from "@/widgets/faq/Faq";
import FinalCta from "@/widgets/final-cta/FinalCta";

const Home = () => {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <HowItWorks />
        <DanSystem />
        <QuestionAnatomy />
        <SkillGraph />
        <Comparison />
        <Exams />
        <PopularSubjects />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
    </>
  );
};

export default Home;
