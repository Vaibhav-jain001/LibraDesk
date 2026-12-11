
import { useEffect, useState } from "react";
import axios from "axios";
import {
    Search,
    Bell,
    ChevronDown,
    BookOpen,
    Users,
    ArrowLeftRight,
    AlertTriangle,
} from "lucide-react";

const API = "http://localhost:5000/api";

function Navbar({ onNavigate, currentUser }) {
    const [search, setSearch] = useState("");
    const [books, setBooks] = useState([]);
    const [students, setStudents] = useState([]);
    const [transactions, setTransactions] = useState([]);
    const [showSearch, setShowSearch] = useState(false);
    const [showNotifications, setShowNotifications] = useState(false);

    // Fetch data for global search and notifications
    useEffect(() => {
        const fetchData = async () => {
            try {
                const [booksRes, studentsRes, transactionsRes] =
                    await Promise.all([
                        axios.get(`${API}/books`),
                        axios.get(`${API}/students`),
                        axios.get(`${API}/transactions`),
                    ]);

                setBooks(booksRes.data);
                setStudents(studentsRes.data);
                setTransactions(transactionsRes.data);
            } catch (error) {
                console.error("Navbar data error:", error);
            }
        };

        fetchData();
    }, []);

    // Keyboard shortcut: Ctrl + K
    useEffect(() => {
        const handleKeyDown = (event) => {
            if (
                (event.ctrlKey || event.metaKey) &&
                event.key.toLowerCase() === "k"
            ) {
                event.preventDefault();
                document.getElementById("global-search")?.focus();
            }

            if (event.key === "Escape") {
                setShowSearch(false);
                setShowNotifications(false);
            }
        };

        window.addEventListener("keydown", handleKeyDown);

        return () => {
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, []);

    // Get today's date in YYYY-MM-DD format
    const getToday = () => {
        const now = new Date();

        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, "0");
        const day = String(now.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    };

    const getDateOnly = (date) => {
        if (!date) return "";
        return String(date).slice(0, 10);
    };

    // Find overdue transactions
    const overdueTransactions = transactions.filter(
        (item) =>
            item.status === "Issued" &&
            getDateOnly(item.due_date) < getToday()
    );

    // Global search
    const query = search.trim().toLowerCase();

    const searchResults = query
        ? [
            ...books
                .filter((book) =>
                    `${book.title} ${book.author} ${book.isbn} ${book.category}`
                        .toLowerCase()
                        .includes(query)
                )
                .slice(0, 5)
                .map((book) => ({
                    id: `book-${book.id}`,
                    title: book.title,
                    detail: `${book.author} • ${book.category}`,
                    type: "Book",
                    icon: BookOpen,
                    page: "books",
                })),

            ...students
                .filter((student) =>
                    `${student.name} ${student.email} ${student.phone || ""} ${student.department || ""}`
                        .toLowerCase()
                        .includes(query)
                )
                .slice(0, 5)
                .map((student) => ({
                    id: `student-${student.id}`,
                    title: student.name,
                    detail: student.email,
                    type: "Student",
                    icon: Users,
                    page: "students",
                })),

            ...transactions
                .filter((item) =>
                    `${item.student_name} ${item.book_title} ${item.status} ${item.id}`
                        .toLowerCase()
                        .includes(query)
                )
                .slice(0, 5)
                .map((item) => ({
                    id: `transaction-${item.id}`,
                    title: item.book_title,
                    detail: `${item.student_name} • ${item.status}`,
                    type: "Transaction",
                    icon: ArrowLeftRight,
                    page: "transactions",
                })),
        ].slice(0, 10)
        : [];

    // Navigate to selected search result
    const openResult = (page) => {
        onNavigate?.(page);
        setSearch("");
        setShowSearch(false);
        setShowNotifications(false);
    };

    return (
        <header className="navbar">
            <div>
                <h2>LibraDesk</h2>
                <p>Library Management System</p>
            </div>

            <div className="navbar-right">

                {/* Global Search */}
                <div className="navbar-search-container">
                    <div className="search-box">
                        <Search size={18} />

                        <input
                            id="global-search"
                            type="text"
                            placeholder="Search books, students..."
                            value={search}
                            onFocus={() => {
                                setShowSearch(true);
                                setShowNotifications(false);
                            }}
                            onChange={(e) => {
                                setSearch(e.target.value);
                                setShowSearch(true);
                            }}
                        />

                        <span>Ctrl K</span>
                    </div>

                    {showSearch && query && (
                        <div className="navbar-dropdown search-dropdown">
                            {searchResults.length === 0 ? (
                                <p className="dropdown-empty">
                                    No matching results found.
                                </p>
                            ) : (
                                searchResults.map((item) => {
                                    const Icon = item.icon;

                                    return (
                                        <button
                                            type="button"
                                            key={item.id}
                                            className="search-result"
                                            onClick={() => openResult(item.page)}
                                        >
                                            <span className="search-result-icon">
                                                <Icon size={17} />
                                            </span>

                                            <span className="search-result-text">
                                                <strong>{item.title}</strong>
                                                <small>{item.detail}</small>
                                            </span>

                                            <span className="search-result-type">
                                                {item.type}
                                            </span>
                                        </button>
                                    );
                                })
                            )}
                        </div>
                    )}
                </div>

                {/* Notifications */}
                <div className="navbar-notification-container">
                    <button
                        type="button"
                        className="notification-btn"
                        aria-label="Notifications"
                        onClick={() => {
                            setShowNotifications(!showNotifications);
                            setShowSearch(false);
                        }}
                    >
                        <Bell size={20} />

                        {overdueTransactions.length > 0 && (
                            <span className="notification-dot"></span>
                        )}
                    </button>

                    {showNotifications && (
                        <div className="navbar-dropdown notification-dropdown">
                            <div className="notification-heading">
                                <strong>Notifications</strong>
                                <span>{overdueTransactions.length}</span>
                            </div>

                            {overdueTransactions.length === 0 ? (
                                <p className="dropdown-empty">
                                    <Bell size={18} />
                                    No overdue books. You're all caught up!
                                </p>
                            ) : (
                                <>
                                    {overdueTransactions.slice(0, 5).map((item) => (
                                        <div
                                            className="notification-item"
                                            key={item.id}
                                        >
                                            <span className="notification-icon">
                                                <AlertTriangle size={17} />
                                            </span>

                                            <span>
                                                <strong>{item.book_title}</strong>
                                                <small>
                                                    {item.student_name} • Due{" "}
                                                    {getDateOnly(item.due_date)}
                                                </small>
                                            </span>
                                        </div>
                                    ))}

                                    <button
                                        type="button"
                                        className="notification-view-all"
                                        onClick={() => openResult("overdue")}
                                    >
                                        View all overdue books
                                    </button>
                                </>
                            )}
                        </div>
                    )}
                </div>

                {/* Logged-in User Profile */}
                <button
                    type="button"
                    className="navbar-user"
                    onClick={() => {
                        if (currentUser?.role === "admin") {
                            onNavigate("admin");
                        }
                    }}
                    title={currentUser?.role === "admin" ? "Open Admin Panel" : "User Profile"}
                >
                    <div className="profile-avatar">
                        {currentUser?.name?.charAt(0).toUpperCase() || "U"}
                    </div>

                    <div className="navbar-user-info">
                        <strong>{currentUser?.name || "User"}</strong>
                        <span>
                            {currentUser?.role === "admin"
                                ? "Administrator"
                                : "Staff"}
                        </span>
                    </div>

                    <ChevronDown size={16} />
                </button>
            </div>
        </header>
    );
}

export default Navbar;
