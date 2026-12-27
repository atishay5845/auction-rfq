import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="lp-footer">
      <div className="lp-container">
        <div className="lp-footer-grid">
          <div>
            <a href="#home" className="lp-brand">
              <div className="brand-mark">BL</div>
              <div className="brand-text">
                <span className="brand-name">BidLedger</span>
                <span className="brand-sub">British Auction RFQ</span>
              </div>
            </a>
            <p className="lp-footer-desc">
              A transparent reverse auction RFQ platform helping procurement buyers and suppliers
              run fair, structured, and auditable bidding events.
            </p>
          </div>

          <div>
            <h3 className="lp-footer-heading">Navigation</h3>
            <ul className="lp-footer-links">
              <li>
                <a href="#home">Home</a>
              </li>
              <li>
                <a href="#how-it-works">How It Works</a>
              </li>
              <li>
                <a href="#features">Features</a>
              </li>
              <li>
                <a href="#about">About</a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="lp-footer-heading">Account</h3>
            <ul className="lp-footer-links">
              <li>
                <Link to="/login">Login</Link>
              </li>
              <li>
                <Link to="/register">Register</Link>
              </li>
              <li>
                <Link to="/auctions">Explore Auctions</Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="lp-footer-bottom">
          <span>© 2026 BidLedger. All rights reserved.</span>
          <span>British Auction RFQ Platform</span>
        </div>
      </div>
    </footer>
  );
}
