
import { useState, useEffect, useRef } from "react";
import axios from "axios";
import {
    Library,
    Search,
    BookOpen,
    UserRound,
    ArrowRight,
    Menu,
    X
} from "lucide-react";

function PublicHome({ onLogin, onRegister }) {
    const [search, setSearch] = useState("");
    const [menuOpen, setMenuOpen] = useState(false);

    const [books, setBooks] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [showCatalogue, setShowCatalogue] = useState(false);

    const catalogueRef = useRef(null);

    // Member registration
    const [showRegister, setShowRegister] = useState(false);
    const [registerData, setRegisterData] = useState({
        name: "",
        email: "",
        password: "",
        confirmPassword: ""
    });
    const [registerMessage, setRegisterMessage] = useState("");
    const [registerLoading, setRegisterLoading] = useState(false);

    // Automatically scroll to catalogue after loading
    useEffect(() => {
        if (showCatalogue && !loading) {
            catalogueRef.current?.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }
    }, [showCatalogue, loading]);

    // Fetch books from backend
    const fetchBooks = async (searchValue = "") => {
        try {
            setLoading(true);
            setError("");
            setShowCatalogue(true);

            const response = await axios.get(
                "http://localhost:5000/api/public/books",
                {
                    params: { search: searchValue }
                }
            );

            setBooks(response.data);

        } catch (error) {
            setError(
                error.response?.data?.message ||
                "Unable to load books. Please try again."
            );

            setBooks([]);

        } finally {
            setLoading(false);
        }
    };

    // Search books
    const handleSearch = (e) => {
        e.preventDefault();
        fetchBooks(search.trim());
    };

    // Explore all books
    const handleExploreBooks = () => {
        setSearch("");
        fetchBooks("");
    };

    const handleRegister = async (e) => {
        e.preventDefault();
        setRegisterMessage("");

        if (registerData.password !== registerData.confirmPassword) {
            setRegisterMessage("Passwords do not match.");
            return;
        }

        try {
            setRegisterLoading(true);

            const response = await axios.post(
                "http://localhost:5000/api/auth/signup",
                {
                    name: registerData.name,
                    email: registerData.email,
                    password: registerData.password
                }
            );

            setRegisterMessage(response.data.message);

            setRegisterData({
                name: "",
                email: "",
                password: "",
                confirmPassword: ""
            });

        } catch (error) {
            setRegisterMessage(
                error.response?.data?.message ||
                "Registration failed. Please try again."
            );
        } finally {
            setRegisterLoading(false);
        }
    };

    return (
        <div className="public-home">

            {/* Navbar */}
            <header className="public-navbar">
                <div className="public-brand">
                    <div className="public-logo">
                        <Library size={24} />
                    </div>
                    <span>LibraDesk</span>
                </div>

                <button
                    className="public-menu-toggle"
                    onClick={() => setMenuOpen(!menuOpen)}
                >
                    {menuOpen ? <X /> : <Menu />}
                </button>

                <nav className={menuOpen ? "public-nav active" : "public-nav"}>
                    <a
                        href="#home"
                        onClick={() => setMenuOpen(false)}
                    >
                        Home
                    </a>

                    <a
                        href="#about"
                        onClick={() => setMenuOpen(false)}
                    >
                        About
                    </a>

                    <button
                        onClick={() => {
                            setMenuOpen(false);
                            onLogin();
                        }}
                    >
                        Staff Login
                    </button>

                    <button
                        className="public-register-btn"
                        onClick={() => {
                            setMenuOpen(false);
                            setShowRegister(true);
                        }}
                    >
                        Become a Member
                    </button>
                </nav>
            </header>

            <main>

                {/* Hero Section */}
                <section className="public-hero" id="home">
                    <div className="public-hero-content">

                        <span className="public-tag">
                            YOUR COMMUNITY LIBRARY
                        </span>

                        <h1>
                            Discover Knowledge.
                            <br />
                            <span>Explore New Worlds.</span>
                        </h1>

                        <p>
                            Explore our collection of books, discover new
                            authors and make reading a part of your everyday life.
                        </p>

                        {/* Search Form */}
                        <form
                            className="public-search"
                            onSubmit={handleSearch}
                        >
                            <Search size={21} />

                            <input
                                type="text"
                                placeholder="Search books, authors or categories..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />

                            <button type="submit">
                                Search
                            </button>
                        </form>

                        {/* Explore Books Button */}
                        <button
                            className="public-explore-btn"
                            onClick={handleExploreBooks}
                        >
                            Explore Books <ArrowRight size={18} />
                        </button>

                    </div>

                    <div className="public-hero-visual">
                        <div className="public-book-icon">
                            <BookOpen size={100} strokeWidth={1.2} />
                        </div>

                        <div className="public-visual-caption">
                            <Library size={20} />
                            <span>A place for every curious mind.</span>
                        </div>
                    </div>
                </section>

                {/* Public Book Catalogue */}
                {showCatalogue && (
                    <section
                        className="public-catalogue"
                        id="catalogue"
                        ref={catalogueRef}
                    >
                        <div className="public-catalogue-heading">

                            <span className="public-tag">
                                OUR COLLECTION
                            </span>

                            <h2>Explore Our Books</h2>

                            <p>
                                Discover books available in our library.
                            </p>

                        </div>

                        {loading && (
                            <p className="catalogue-message">
                                Loading books...
                            </p>
                        )}

                        {error && (
                            <p className="catalogue-error">
                                {error}
                            </p>
                        )}

                        {!loading && !error && books.length === 0 && (
                            <p className="catalogue-message">
                                No books found. Try another search.
                            </p>
                        )}

                        {!loading && !error && books.length > 0 && (
                            <div className="public-book-grid">

                                {books.map((book) => (
                                    <div
                                        className="public-book-card"
                                        key={book.id}
                                    >
                                        <div className="public-book-card-icon">
                                            <BookOpen size={34} />
                                        </div>

                                        <span className="public-book-category">
                                            {book.category}
                                        </span>

                                        <h3>{book.title}</h3>

                                        <p>By {book.author}</p>

                                        <div className="public-book-details">
                                            <span>
                                                ISBN: {book.isbn}
                                            </span>

                                            <span>
                                                Shelf: {book.shelf}
                                            </span>
                                        </div>

                                        <div className="public-book-availability">
                                            {book.available > 0
                                                ? `${book.available} copies available`
                                                : "Currently unavailable"}
                                        </div>

                                    </div>
                                ))}

                            </div>
                        )}

                    </section>
                )}

                {/* About Section */}
                <section className="public-about" id="about">

                    <div className="public-about-icon">
                        <UserRound size={30} />
                    </div>

                    <div>
                        <h2>A library open to everyone</h2>

                        <p>
                            Become a member to access borrowing services,
                            reserve books and manage your library account online.
                        </p>
                    </div>

                    <button onClick={() => setShowRegister(true)}>
                        Join the Library <ArrowRight size={17} />
                    </button>

                </section>

            </main>

            {/* Member Registration Modal */}
            {showRegister && (
                <div className="register-overlay">
                    <div className="register-modal">

                        <button
                            className="register-close"
                            onClick={() => {
                                setShowRegister(false);
                                setRegisterMessage("");
                            }}
                        >
                            <X size={22} />
                        </button>

                        <div className="register-heading">
                            <Library size={35} />
                            <h2>Become a Member</h2>
                            <p>Create your LibraDesk library account.</p>
                        </div>

                        <form onSubmit={handleRegister}>

                            <input
                                type="text"
                                placeholder="Full Name"
                                value={registerData.name}
                                onChange={(e) =>
                                    setRegisterData({
                                        ...registerData,
                                        name: e.target.value
                                    })
                                }
                                required
                            />

                            <input
                                type="email"
                                placeholder="Email Address"
                                value={registerData.email}
                                onChange={(e) =>
                                    setRegisterData({
                                        ...registerData,
                                        email: e.target.value
                                    })
                                }
                                required
                            />

                            <input
                                type="password"
                                placeholder="Password (minimum 6 characters)"
                                value={registerData.password}
                                onChange={(e) =>
                                    setRegisterData({
                                        ...registerData,
                                        password: e.target.value
                                    })
                                }
                                minLength={6}
                                required
                            />

                            <input
                                type="password"
                                placeholder="Confirm Password"
                                value={registerData.confirmPassword}
                                onChange={(e) =>
                                    setRegisterData({
                                        ...registerData,
                                        confirmPassword: e.target.value
                                    })
                                }
                                required
                            />

                            {registerMessage && (
                                <p className="register-message">
                                    {registerMessage}
                                </p>
                            )}

                            <button
                                type="submit"
                                disabled={registerLoading}
                            >
                                {registerLoading ? "Registering..." : "Create Account"}
                            </button>

                        </form>

                        <p className="register-login-text">
                            Already a member?{" "}
                            <span onClick={() => {
                                setShowRegister(false);
                                onLogin();
                            }}>
                                Login here
                            </span>
                        </p>

                    </div>
                </div>
            )}

            {/* Footer */}
            <footer className="public-footer">
                <strong>LibraDesk</strong>

                <span>
                    Connecting people through books and knowledge.
                </span>

                <span>
                    © {new Date().getFullYear()} LibraDesk
                </span>
            </footer>

        </div>
    );
}

export default PublicHome;
