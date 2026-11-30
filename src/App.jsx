import { useEffect, useState } from "react";
import Home from "./pages/Home";
import Class from "./pages/Class";
import Book from "./pages/Book";
import Checkout from "./pages/Checkout";
import Contact from "./pages/Contact";
import Community from "./pages/Community";
import Blog from "./pages/Blog";
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import AdminCourses from "./pages/AdminCourses";
import AdminBooks from "./pages/AdminBooks";
import AdminOrders from "./pages/AdminOrders";
import AdminCommunities from "./pages/AdminCommunities";
import AdminSettings from "./pages/AdminSettings";
import AdminBlogs from "./pages/AdminBlogs";
import AdminAchievements from "./pages/AdminAchievements";
import WhatsAppFloat from "./components/common/WhatsAppFloat";
import { SpeedInsights } from "@vercel/speed-insights/react";
import { Analytics } from "@vercel/analytics/react";

function App() {
  const [currentPath, setCurrentPath] = useState(
    () => window.location.pathname.replace(/\/+$/, "") || "/",
  );

  useEffect(() => {
    const onPop = () => {
      setCurrentPath(window.location.pathname.replace(/\/+$/, "") || "/");
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // Halaman admin: tanpa WhatsApp float & analytics
  if (currentPath === "/admin/login") return <AdminLogin />;
  if (currentPath === "/admin") return <AdminDashboard />;
  if (currentPath === "/admin/courses") return <AdminCourses />;
  if (currentPath === "/admin/books") return <AdminBooks />;
  if (currentPath === "/admin/orders") return <AdminOrders />;
  if (currentPath === "/admin/communities") return <AdminCommunities />;
  if (currentPath === "/admin/settings") return <AdminSettings />;
  if (currentPath === "/admin/blogs") return <AdminBlogs />;
  if (currentPath === "/admin/achievements") return <AdminAchievements />;

  return (
    <>
      {currentPath === "/class" || currentPath === "/kelas" ? (
        <Class />
      ) : currentPath === "/book" || currentPath === "/books" ? (
        <Book />
      ) : currentPath === "/checkout" ? (
        <Checkout />
      ) : currentPath === "/contact" || currentPath === "/kontak" ? (
        <Contact />
      ) : currentPath === "/community" || currentPath === "/komunitas" ? (
        <Community />
      ) : currentPath === "/blog" || currentPath.startsWith("/blog/") ? (
        <Blog
          slug={
            currentPath.startsWith("/blog/")
              ? decodeURIComponent(currentPath.slice(6))
              : null
          }
        />
      ) : (
        <Home />
      )}

      {/* WhatsApp Float Button - appears on all pages */}
      <WhatsAppFloat />
      <SpeedInsights />
      <Analytics />
    </>
  );
}

export default App;
