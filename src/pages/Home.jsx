import ModernNav from "../components/common/ModernNav";
import GsapSmoothWrapper from "../components/common/GsapSmoothWrapper";
import Hero from "../components/section/Hero";
import About from "../components/section/Aboute";
import Course from "../components/section/Course";
import Content from "../components/section/Content";
import { FinalCtaSection } from "../components/imageworks/FinalCtaSection";
import Footer from "../components/layout/Footer";
import Cart from "../components/common/Cart";
import ScrollQueenGuide from "../components/reactbits/ScrollQueenGuide";

function Home() {
  return (
    <div className="font-jakarta bg-[#0a0a0a] text-[#fafafa] [overflow-x:clip] w-full">
      <ModernNav />
      <GsapSmoothWrapper>
        <main id="main-content" className="flex-1">
          <Hero />
          <About />
          <FinalCtaSection />
          <Course />
          <Content />
        </main>
        <Footer />
      </GsapSmoothWrapper>
      <Cart />
      <ScrollQueenGuide />
    </div>
  );
}

export default Home;
