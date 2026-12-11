
import { useState, useEffect } from "react";
import axios from "axios";

import {
    LayoutDashboard,
    BookOpen,
    Library,
    Bookmark,
    Wallet,
    LogOut,
    UserRound
} from "lucide-react";

function MemberDashboard({ currentUser, onLogout }) {
    const [activePage, setActivePage] = useState("dashboard");
    const [books, setBooks] = useState([]);
    const [borrowedBooks, setBorrowedBooks] = useState([]);
    const [fines, setFines] = useState([]);
    const [reservations, setReservations] = useState([]);

    // Fetch all public books
    useEffect(() => {
        const fetchBooks = async () => {
            try {
                const response = await axios.get(
                    "http://localhost:5000/api/public/books"
                );

                setBooks(response.data);
            } catch (error) {
                console.error("Error fetching books:", error);
            }
        };

        fetchBooks();
    }, []);

    // Fetch borrowed books of logged-in member
    useEffect(() => {
        if (activePage !== "borrowed") return;

        const fetchBorrowedBooks = async () => {
            try {
                const token = localStorage.getItem("token");

                const response = await axios.get(
                    "http://localhost:5000/api/member/borrowed-books",
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }
                );

                setBorrowedBooks(response.data);
            } catch (error) {
                console.error("Error fetching borrowed books:", error);
            }
        };

        fetchBorrowedBooks();
    }, [activePage]);

    // Fetch fines of logged-in member
    useEffect(() => {
        if (activePage !== "fines") return;

        const fetchFines = async () => {
            try {
                const token = localStorage.getItem("token");

                const response = await axios.get(
                    "http://localhost:5000/api/member/fines",
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }
                );

                setFines(response.data);
            } catch (error) {
                console.error("Error fetching fines:", error);
            }
        };

        fetchFines();
    }, [activePage]);

    // Fetch reservations of logged-in member
    useEffect(() => {
        if (activePage !== "reservations") return;

        const fetchReservations = async () => {
            try {
                const token = localStorage.getItem("token");

                const response = await axios.get(
                    "http://localhost:5000/api/member/reservations",
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }
                );

                setReservations(response.data);
            } catch (error) {
                console.error("Error fetching reservations:", error);
            }
        };

        fetchReservations();
    }, [activePage]);

    // Reserve a book
    const handleReserveBook = async (bookId) => {
        try {
            const token = localStorage.getItem("token");

            const response = await axios.post(
                "http://localhost:5000/api/member/reservations",
                { book_id: bookId },
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            alert(response.data.message);

        } catch (error) {
            alert(
                error.response?.data?.message ||
                "Unable to reserve book."
            );
        }
    };

    return (
        <div className="member-dashboard">

            {/* Sidebar */}
            <aside className="member-sidebar">

                <div className="member-brand">
                    <Library size={28} />
                    <h2>LibraDesk</h2>
                </div>

                <p className="sidebar-label">MAIN MENU</p>

                <nav className="member-nav">

                    <button onClick={() => setActivePage("dashboard")}>
                        <LayoutDashboard size={19} />
                        Dashboard
                    </button>

                    <button onClick={() => setActivePage("books")}>
                        <BookOpen size={19} />
                        Browse Books
                    </button>

                    <button onClick={() => setActivePage("borrowed")}>
                        <Library size={19} />
                        My Borrowed Books
                    </button>

                    <button onClick={() => setActivePage("reservations")}>
                        <Bookmark size={19} />
                        My Reservations
                    </button>

                    <button onClick={() => setActivePage("fines")}>
                        <Wallet size={19} />
                        My Fines
                    </button>

                </nav>

                <button className="member-logout" onClick={onLogout}>
                    <LogOut size={19} />
                    Logout
                </button>

            </aside>

            {/* Main Content */}
            <main className="member-main">

                <header className="member-topbar">

                    <h3>Member Dashboard</h3>

                    <div className="member-profile">
                        <UserRound size={20} />
                        <span>{currentUser.name}</span>
                    </div>

                </header>

                {/* Dashboard Page */}
                {activePage === "dashboard" && (
                    <section className="member-content">

                        <h1>Welcome, {currentUser.name}!</h1>

                        <p>
                            Manage your library activities from one place.
                        </p>

                        <div className="member-cards">

                            <div
                                className="member-card"
                                onClick={() => setActivePage("books")}
                                style={{ cursor: "pointer" }}
                            >
                                <BookOpen size={28} />
                                <h3>Browse Books</h3>
                                <p>Explore books available in our library.</p>
                            </div>

                            <div
                                className="member-card"
                                onClick={() => setActivePage("borrowed")}
                                style={{ cursor: "pointer" }}
                            >
                                <Library size={28} />
                                <h3>My Borrowed Books</h3>
                                <p>View your currently borrowed books.</p>
                            </div>

                            <div
                                className="member-card"
                                onClick={() => setActivePage("reservations")}
                                style={{ cursor: "pointer" }}
                            >
                                <Bookmark size={28} />
                                <h3>My Reservations</h3>
                                <p>View your book reservations.</p>
                            </div>

                            <div
                                className="member-card"
                                onClick={() => setActivePage("fines")}
                                style={{ cursor: "pointer" }}
                            >
                                <Wallet size={28} />
                                <h3>My Fines</h3>
                                <p>Check your pending library fines.</p>
                            </div>

                        </div>

                    </section>
                )}

                {/* Browse Books Page */}
                {activePage === "books" && (
                    <section className="member-content">

                        <h1>Browse Books</h1>

                        <p>Explore books available in our library.</p>

                        <div className="member-cards">

                            {books.length === 0 ? (
                                <p>No books available right now.</p>
                            ) : (
                                books.map((book) => (
                                    <div className="member-card" key={book.id}>

                                        <BookOpen size={28} />

                                        <h3>{book.title}</h3>

                                        <p>Author: {book.author}</p>

                                        <p>Category: {book.category}</p>

                                        <p>Available: {book.available}</p>

                                        {Number(book.available) === 0 && (
                                            <button
                                                className="reserve-book-btn"
                                                onClick={() => handleReserveBook(book.id)}
                                            >
                                                <Bookmark size={17} />
                                                <span>Reserve This Book</span>
                                            </button>
                                        )}

                                    </div>
                                ))
                            )}

                        </div>

                    </section>
                )}

                {/* My Borrowed Books Page */}
                {activePage === "borrowed" && (
                    <section className="member-content">

                        <h1>My Borrowed Books</h1>

                        <p>
                            View your currently borrowed books and due dates.
                        </p>

                        {borrowedBooks.length === 0 ? (
                            <p>You have no currently borrowed books.</p>
                        ) : (
                            <div className="member-cards">

                                {borrowedBooks.map((book) => (
                                    <div
                                        className="member-card"
                                        key={book.transaction_id}
                                    >

                                        <BookOpen size={28} />

                                        <h3>{book.title}</h3>

                                        <p>Author: {book.author}</p>

                                        <p>Category: {book.category}</p>

                                        <p>
                                            Issue Date:{" "}
                                            {new Date(book.issue_date).toLocaleDateString()}
                                        </p>

                                        <p>
                                            Due Date:{" "}
                                            {new Date(book.due_date).toLocaleDateString()}
                                        </p>

                                    </div>
                                ))}

                            </div>
                        )}

                    </section>
                )}

                {/* My Fines Page */}
                {activePage === "fines" && (
                    <section className="member-content">

                        <h1>My Fines</h1>

                        <p>
                            View your library fines and payment status.
                        </p>

                        {fines.length === 0 ? (
                            <p>You have no library fines.</p>
                        ) : (
                            <div className="member-cards">

                                {fines.map((fine) => (
                                    <div
                                        className="member-card"
                                        key={fine.id}
                                    >

                                        <Wallet size={28} />

                                        <h3>{fine.book_title}</h3>

                                        <p>
                                            Overdue Days: {fine.overdue_days}
                                        </p>

                                        <p>
                                            Fine Amount: ₹{fine.fine_amount}
                                        </p>

                                        <p>
                                            Payment Status: {fine.payment_status}
                                        </p>

                                        {fine.paid_at && (
                                            <p>
                                                Paid On:{" "}
                                                {new Date(fine.paid_at).toLocaleDateString()}
                                            </p>
                                        )}

                                    </div>
                                ))}

                            </div>
                        )}

                    </section>
                )}

                {/* My Reservations Page */}
                {activePage === "reservations" && (
                    <section className="member-content">

                        <h1>My Reservations</h1>

                        <p>
                            View your reserved books and reservation status.
                        </p>

                        {reservations.length === 0 ? (
                            <p>You have no book reservations.</p>
                        ) : (
                            <div className="member-cards">

                                {reservations.map((reservation) => (
                                    <div
                                        className="member-card"
                                        key={reservation.id}
                                    >

                                        <Bookmark size={28} />

                                        <h3>{reservation.book_title}</h3>

                                        <p>Author: {reservation.author}</p>

                                        <p>
                                            Reservation Date:{" "}
                                            {new Date(
                                                reservation.reservation_date
                                            ).toLocaleDateString()}
                                        </p>

                                        <p>
                                            Status: {reservation.status}
                                        </p>

                                    </div>
                                ))}

                            </div>
                        )}

                    </section>
                )}

            </main>

        </div>
    );
}

export default MemberDashboard;
