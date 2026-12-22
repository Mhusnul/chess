import { useEffect, useState } from "react";
import Home from "./pages/Home";
import Class from "./pages/Class";
import Book from "./pages/Book";
import Checkout from "./pages/Checkout";
import Contact from "./pages/Contact";
import Community from "./pages/Community";
import Blog from "./pages/Blog";
import Auth from "./pages/Auth";
import Account from "./pages/Account";
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import AdminCourses from "./pages/AdminCourses";
import AdminBooks from "./pages/AdminBooks";
import AdminOrders from "./pages/AdminOrders";
import AdminReviews from "./pages/AdminReviews";
import AdminSchedule from "./pages/AdminSchedule";
import AdminJournals from "./pages/AdminJournals";
import AdminUsers from "./pages/AdminUsers";
import AdminCommunities from "./pages/AdminCommunities";
import AdminSettings from "./pages/AdminSettings";
import AdminBlogs from "./pages/AdminBlogs";
import AdminAchievements from "./pages/AdminAchievements";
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

  useEffect(() => {
    try {
      window.localStorage.removeItem("dziths-theme");
    } catch {
      // ignore storage errors
    }
    delete document.documentElement.dataset.theme;
    document.body.style.backgroundColor = "";
  }, []);

  // Halaman admin: tanpa analytics & toggle
  if (currentPath === "/admin/login") return <AdminLogin />;
  if (currentPath === "/admin") return <AdminDashboard />;
  if (currentPath === "/admin/courses") return <AdminCourses />;
  if (currentPath === "/admin/books") return <AdminBooks />;
  if (currentPath === "/admin/orders") return <AdminOrders />;
  if (currentPath === "/admin/reviews") return <AdminReviews />;
  if (currentPath === "/admin/schedule") return <AdminSchedule />;
  if (currentPath === "/admin/journals") return <AdminJournals />;
  if (currentPath === "/admin/users") return <AdminUsers />;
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
      ) : currentPath === "/login" ? (
        <Auth initialMode="login" />
      ) : currentPath === "/register" ? (
        <Auth initialMode="register" />
      ) : currentPath === "/account" || currentPath === "/profile" ? (
        <Account />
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

      <SpeedInsights />
      <Analytics />
    </>
  );
}

export default App;
