"use client"
import ReviewForm from "@/features/reviews";
import Advantages from "@/widgets/advantages/Advantages";
import Hero from "@/widgets/hero";
import HowItWorks from "@/widgets/how-it-works";
import PopularSubjects from "@/widgets/pop-subjects/PopularSubjects";

const Home = () => {
  return (
    <>
      <Hero />
      <Advantages />
      <PopularSubjects />
      <HowItWorks />
      <ReviewForm />
    </>
  );
};

export default Home;