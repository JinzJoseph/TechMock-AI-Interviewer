
import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { logout, reset } from "../features/auth/authSlice";

const Header = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const location = useLocation();

  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const { user } = useSelector((state) => state.auth);

  // Logout functionality
  const onLogout = () => {
    dispatch(logout());
    dispatch(reset());
    setIsMenuOpen(false);
    navigate("/login");
  };

  // Check active route
  const isActive = (path) => location.pathname === path;

  // Navigation link styles
  const navLinkClass = (path) =>
    `text-sm font-medium transition-colors duration-200 ${
      isActive(path)
        ? "text-teal-700"
        : "text-gray-600 hover:text-teal-700"
    }`;

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        <div className="flex items-center justify-between h-16">

          {/* Logo */}
          <Link to="/" className="flex items-center gap-2">
            <div className="w-9 h-9 flex items-center justify-center rounded-lg bg-teal-700 text-white font-bold text-lg">
              AI
            </div>

            <span className="text-lg font-semibold text-gray-900">
              TechMock AI <span className="text-teal-700">Interviewer</span>
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-8">

            {user ? (
              <>
                <Link to="/" className={navLinkClass("/")}>
                  Dashboard
                </Link>

                <Link to="/profile" className={navLinkClass("/profile")}>
                  Profile
                </Link>

                {/* User Information */}
                <div className="flex items-center gap-2 border-l border-gray-200 pl-6">
                  <div className="w-8 h-8 rounded-full bg-teal-100 text-teal-800 flex items-center justify-center text-sm font-semibold">
                    {user.name?.charAt(0).toUpperCase()}
                  </div>

                  <span className="text-sm font-medium text-gray-700">
                    {user.name}
                  </span>
                </div>

                {/* Logout */}
                <button
                  onClick={onLogout}
                  className="text-sm font-medium text-gray-600 hover:text-red-600 transition-colors"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className={navLinkClass("/login")}>
                  Login
                </Link>

                <Link
                  to="/register"
                  className="px-5 py-2 rounded-md bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 transition-colors"
                >
                  Get Started
                </Link>
              </>
            )}

          </nav>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="md:hidden p-2 text-gray-600 hover:text-teal-700"
            aria-label="Toggle navigation menu"
            aria-expanded={isMenuOpen}
          >
            {isMenuOpen ? (
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            ) : (
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
            )}
          </button>

        </div>

        {/* Mobile Navigation */}
        {isMenuOpen && (
          <div className="md:hidden border-t border-gray-200 py-4 space-y-4">

            {user ? (
              <>
                <div className="text-sm font-semibold text-gray-800 pb-2">
                  Welcome, {user.name}
                </div>

                <Link
                  to="/"
                  onClick={() => setIsMenuOpen(false)}
                  className={`block ${navLinkClass("/")}`}
                >
                  Dashboard
                </Link>

                <Link
                  to="/profile"
                  onClick={() => setIsMenuOpen(false)}
                  className={`block ${navLinkClass("/profile")}`}
                >
                  Profile
                </Link>

                <button
                  onClick={onLogout}
                  className="block text-sm font-medium text-red-600 hover:text-red-700"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setIsMenuOpen(false)}
                  className={`block ${navLinkClass("/login")}`}
                >
                  Login
                </Link>

                <Link
                  to="/register"
                  onClick={() => setIsMenuOpen(false)}
                  className="block text-sm font-medium text-teal-700"
                >
                  Get Started
                </Link>
              </>
            )}

          </div>
        )}

      </div>
    </header>
  );
};

export default Header;
