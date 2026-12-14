import Masthead from "@/components/Masthead";
import Footer from "@/components/Footer";

// About, Contact and Privacy: plain text pages (Google AdSense asks for them).
export default function InfoPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="site">
      <Masthead active="" />
      <main className="wrap info">
        <h1 className="page-title">{title}</h1>
        {children}
      </main>
      <Footer />
    </div>
  );
}
