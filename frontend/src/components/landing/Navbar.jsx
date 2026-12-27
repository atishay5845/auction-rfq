import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const NAV_ITEMS = [
  { label: "Home", href: "#home" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "Features", href: "#features" },
  { label: "About", href: "#about" },
];

export default function Navbar() {
  const { user } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 12);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className={`lp-nav ${scrolled ? "scrolled" : ""}`}>
      <div className="lp-container lp-nav-inner">
        <a href="#home" className="lp-brand" onClick={closeMenu}>
          <div className="brand-mark">BL</div>
          <div className="brand-text">
            <span className="brand-name">BidLedger</span>
            <span className="brand-sub">British Auction RFQ</span>
          </div>
        </a>

        <nav className="lp-nav-links" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => (
            <a key={item.href} href={item.href} className="lp-nav-link">
              {item.label}
            </a>
          ))}
        </nav>

        <div className="lp-nav-actions">
          {user ? (
            <>
              <Link to="/auctions" className="btn btn-ghost">
                Auctions
              </Link>
              <Link to="/dashboard" className="btn btn-primary">
                Go to Dashboard
              </Link>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost">
                Login
              </Link>
              <Link to="/register" className="btn btn-primary">
                Get Started
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="lp-mobile-toggle"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={19} /> : <Menu size={19} />}
        </button>
      </div>

      <nav
        className={`lp-mobile-menu ${menuOpen ? "open" : ""}`}
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.map((item) => (
          <a key={item.href} href={item.href} className="lp-nav-link" onClick={closeMenu}>
            {item.label}
          </a>
        ))}

        <div className="lp-mobile-actions">
          {user ? (
            <>
              <Link to="/auctions" className="btn btn-secondary" onClick={closeMenu}>
                Auctions
              </Link>
              <Link to="/dashboard" className="btn btn-primary" onClick={closeMenu}>
                Dashboard
              </Link>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-secondary" onClick={closeMenu}>
                Login
              </Link>
              <Link to="/register" className="btn btn-primary" onClick={closeMenu}>
                Get Started
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
