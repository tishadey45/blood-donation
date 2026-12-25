import Banner from "../components/home/banner";
import ContactSection from "../components/home/contact-section";
import FeaturedSection from "../components/home/featured-section";

export default function Home() {
  return (
    <main>
      <Banner />
      <FeaturedSection />
      <ContactSection />
    </main>
  );
}
