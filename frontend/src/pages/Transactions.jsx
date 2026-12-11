
import { useEffect, useState } from "react";
import axios from "axios";
import Swal from "sweetalert2";

import {
    Plus,
    Search,
    ArrowLeftRight,
    BookOpen,
    RotateCcw,
    X,
    Bookmark,
} from "lucide-react";

import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";

const API = "http://localhost:5000/api";

function Transactions({ onNavigate }) {
    const [transactions, setTransactions] = useState([]);
    const [books, setBooks] = useState([]);
    const [students, setStudents] = useState([]);
    const [reservations, setReservations] = useState([]);

    const [search, setSearch] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");

    const [form, setForm] = useState({
        student_id: "",
        book_id: "",
        due_date: "",
    });

    // Get today's date in YYYY-MM-DD format
    const getToday = () => {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, "0");
        const day = String(now.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    };

    // Fetch all required data
    const fetchData = async () => {
        try {
            const [
                transactionResponse,
                bookResponse,
                studentResponse,
                reservationResponse,
            ] = await Promise.all([
                axios.get(`${API}/transactions`),
                axios.get(`${API}/books`),
                axios.get(`${API}/students`),
                axios.get(`${API}/reservations`),
            ]);

            setTransactions(transactionResponse.data);
            setBooks(bookResponse.data);
            setStudents(studentResponse.data);
            setReservations(reservationResponse.data);

        } catch (error) {
            console.error("Error fetching data:", error);
            setMessage("Unable to load transaction data.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    // Handle form inputs
    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value,
        });
    };

    // Issue a new book
    const handleIssue = async (e) => {
        e.preventDefault();

        if (
            !form.student_id ||
            !form.book_id ||
            !form.due_date
        ) {
            setMessage("Please complete all issue details.");
            return;
        }

        if (form.due_date < getToday()) {
            setMessage("Due date cannot be in the past.");
            return;
        }

        const result = await Swal.fire({
            title: "Issue Book?",
            text: "Are you sure you want to issue this book to the selected student?",
            icon: "question",
            showCancelButton: true,
            confirmButtonColor: "#4f46e5",
            cancelButtonColor: "#64748b",
            confirmButtonText: "Yes, Issue Book",
            cancelButtonText: "Cancel",
        });

        if (!result.isConfirmed) return;

        try {
            await axios.post(`${API}/transactions/issue`, {
                student_id: Number(form.student_id),
                book_id: Number(form.book_id),
                due_date: form.due_date,
            });

            setShowForm(false);

            setForm({
                student_id: "",
                book_id: "",
                due_date: "",
            });

            await fetchData();

            Swal.fire({
                title: "Book Issued!",
                text: "The book has been issued successfully.",
                icon: "success",
                confirmButtonColor: "#4f46e5",
            });

        } catch (error) {
            Swal.fire({
                title: "Issue Failed",
                text: error.response?.data?.message ||
                    "Unable to issue book.",
                icon: "error",
                confirmButtonColor: "#4f46e5",
            });
        }
    };

    // Issue an approved reservation
    const handleIssueReservation = async (reservation) => {
        const result = await Swal.fire({
            title: "Issue Reserved Book",
            text: `Issue "${reservation.book_title}" to ${reservation.student_name}?`,
            input: "date",
            inputLabel: "Select Due Date",
            inputAttributes: {
                min: getToday(),
            },
            showCancelButton: true,
            confirmButtonText: "Issue Book",
            confirmButtonColor: "#4f46e5",
            cancelButtonText: "Cancel",
            inputValidator: (value) => {
                if (!value) {
                    return "Please select a due date.";
                }
            },
        });

        if (!result.isConfirmed) return;

        try {
            await axios.post(
                `${API}/transactions/issue-reservation/${reservation.id}`,
                {
                    due_date: result.value,
                }
            );

            await fetchData();

            Swal.fire({
                title: "Book Issued!",
                text: "The reserved book has been issued successfully.",
                icon: "success",
                confirmButtonColor: "#4f46e5",
            });

        } catch (error) {
            Swal.fire({
                title: "Issue Failed",
                text: error.response?.data?.message ||
                    "Unable to issue reserved book.",
                icon: "error",
                confirmButtonColor: "#4f46e5",
            });
        }
    };

    // Return a book
    const handleReturn = async (id) => {
        const result = await Swal.fire({
            title: "Return Book?",
            text: "Are you sure you want to return this book?",
            icon: "question",
            showCancelButton: true,
            confirmButtonColor: "#4f46e5",
            cancelButtonColor: "#64748b",
            confirmButtonText: "Yes, Return Book",
            cancelButtonText: "Cancel",
        });

        if (!result.isConfirmed) return;

        try {
            const response = await axios.put(
                `${API}/transactions/return/${id}`
            );

            await fetchData();

            const { overdueDays, fineAmount } = response.data;

            Swal.fire({
                title: "Book Returned!",
                text: overdueDays > 0
                    ? `Book returned successfully. Fine generated: INR ${Number(fineAmount).toFixed(2)} for ${overdueDays} overdue days.`
                    : "The book has been returned successfully. No fine generated.",
                icon: "success",
                confirmButtonColor: "#4f46e5",
            });

        } catch (error) {
            Swal.fire({
                title: "Return Failed",
                text: error.response?.data?.message ||
                    "Unable to return book.",
                icon: "error",
                confirmButtonColor: "#4f46e5",
            });
        }
    };

    // Format date
    const formatDate = (date) => {
        if (!date) return "-";

        return new Date(date).toLocaleDateString("en-IN");
    };

    // Search transactions
    const filteredTransactions = transactions.filter((transaction) =>
        `${transaction.student_name} ${transaction.book_title} ${transaction.status} ${transaction.id}`
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    const issuedCount = transactions.filter(
        (item) => item.status === "Issued"
    ).length;

    const returnedCount = transactions.filter(
        (item) => item.status === "Returned"
    ).length;

    const availableBooks = books.filter(
        (book) => Number(book.available) > 0
    );

    // Only approved reservations can be issued
    const approvedReservations = reservations.filter(
        (reservation) => reservation.status === "Approved"
    );

    return (
        <div className="app-layout">
            <Sidebar
                onNavigate={onNavigate}
                activePage="transactions"
            />

            <main className="main-content">
                <Navbar onNavigate={onNavigate} />

                <div className="dashboard-content">
                    <div className="page-heading">
                        <div>
                            <h1>Issue & Return</h1>
                            <p>
                                Manage book lending and return transactions.
                            </p>
                        </div>

                        <button
                            className="primary-btn"
                            onClick={() => {
                                setMessage("");
                                setForm({
                                    student_id: "",
                                    book_id: "",
                                    due_date: "",
                                });
                                setShowForm(true);
                            }}
                        >
                            <Plus size={18} />
                            Issue New Book
                        </button>
                    </div>

                    {message && (
                        <p className="books-message">{message}</p>
                    )}

                    {/* Transaction Statistics */}
                    <div className="transaction-stats">
                        <div className="panel transaction-stat">
                            <div className="transaction-stat-icon">
                                <ArrowLeftRight size={22} />
                            </div>
                            <div>
                                <p>Total Transactions</p>
                                <h2>{transactions.length}</h2>
                            </div>
                        </div>

                        <div className="panel transaction-stat">
                            <div className="transaction-stat-icon">
                                <BookOpen size={22} />
                            </div>
                            <div>
                                <p>Currently Issued</p>
                                <h2>{issuedCount}</h2>
                            </div>
                        </div>

                        <div className="panel transaction-stat">
                            <div className="transaction-stat-icon">
                                <RotateCcw size={22} />
                            </div>
                            <div>
                                <p>Returned Books</p>
                                <h2>{returnedCount}</h2>
                            </div>
                        </div>
                    </div>

                    {/* Approved Reservations */}
                    <section className="panel">
                        <div className="panel-header">
                            <div>
                                <h3>
                                    <Bookmark
                                        size={19}
                                        style={{
                                            marginRight: "8px",
                                            verticalAlign: "middle",
                                        }}
                                    />
                                    Approved Reservations
                                </h3>
                                <p>
                                    Issue books to members whose reservations
                                    have been approved.
                                </p>
                            </div>

                            <span className="transaction-status status-issued">
                                {approvedReservations.length} Approved
                            </span>
                        </div>

                        <div className="table-wrapper">
                            <table>
                                <thead>
                                    <tr>
                                        <th>ID</th>
                                        <th>MEMBER</th>
                                        <th>EMAIL</th>
                                        <th>BOOK</th>
                                        <th>AUTHOR</th>
                                        <th>RESERVATION DATE</th>
                                        <th>ACTION</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {loading ? (
                                        <tr>
                                            <td colSpan="7">
                                                Loading reservations...
                                            </td>
                                        </tr>
                                    ) : approvedReservations.length === 0 ? (
                                        <tr>
                                            <td colSpan="7">
                                                No approved reservations found.
                                            </td>
                                        </tr>
                                    ) : (
                                        approvedReservations.map((reservation) => (
                                            <tr key={reservation.id}>
                                                <td>#{reservation.id}</td>
                                                <td>{reservation.student_name}</td>
                                                <td>{reservation.student_email}</td>
                                                <td>{reservation.book_title}</td>
                                                <td>{reservation.author}</td>
                                                <td>
                                                    {formatDate(
                                                        reservation.reservation_date
                                                    )}
                                                </td>
                                                <td>
                                                    <button
                                                        className="primary-btn"
                                                        onClick={() =>
                                                            handleIssueReservation(
                                                                reservation
                                                            )
                                                        }
                                                    >
                                                        <BookOpen size={15} />
                                                        Issue Book
                                                    </button>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </section>

                    {/* Transaction History */}
                    <section className="panel">
                        <div className="panel-header">
                            <div>
                                <h3>Transaction History</h3>
                                <p>
                                    Track all issued and returned books.
                                </p>
                            </div>

                            <div className="books-search">
                                <Search size={19} className="search-icon" />

                                <input
                                    type="text"
                                    placeholder="Search by student, book, status or ID..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                />

                                {search && (
                                    <button
                                        type="button"
                                        className="search-clear"
                                        onClick={() => setSearch("")}
                                        title="Clear search"
                                    >
                                        <X size={16} />
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="table-wrapper">
                            <table>
                                <thead>
                                    <tr>
                                        <th>ID</th>
                                        <th>STUDENT</th>
                                        <th>BOOK</th>
                                        <th>ISSUE DATE</th>
                                        <th>DUE DATE</th>
                                        <th>RETURN DATE</th>
                                        <th>STATUS</th>
                                        <th>ACTION</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {loading ? (
                                        <tr>
                                            <td colSpan="8">
                                                Loading transactions...
                                            </td>
                                        </tr>
                                    ) : filteredTransactions.length === 0 ? (
                                        <tr>
                                            <td colSpan="8">
                                                No transactions found.
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredTransactions.map((transaction) => (
                                            <tr key={transaction.id}>
                                                <td>#{transaction.id}</td>
                                                <td>{transaction.student_name}</td>
                                                <td>{transaction.book_title}</td>
                                                <td>
                                                    {formatDate(transaction.issue_date)}
                                                </td>
                                                <td>
                                                    {formatDate(transaction.due_date)}
                                                </td>
                                                <td>
                                                    {formatDate(transaction.return_date)}
                                                </td>

                                                <td>
                                                    <span
                                                        className={`transaction-status ${
                                                            transaction.status === "Issued"
                                                                ? "status-issued"
                                                                : "status-returned"
                                                        }`}
                                                    >
                                                        {transaction.status}
                                                    </span>
                                                </td>

                                                <td>
                                                    {transaction.status === "Issued" ? (
                                                        <button
                                                            className="return-btn"
                                                            onClick={() =>
                                                                handleReturn(transaction.id)
                                                            }
                                                        >
                                                            <RotateCcw size={15} />
                                                            Return
                                                        </button>
                                                    ) : (
                                                        <span className="returned-label">
                                                            Completed
                                                        </span>
                                                    )}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </section>

                    {/* Issue Book Modal */}
                    {showForm && (
                        <div className="modal-overlay">
                            <div className="book-modal">
                                <div className="modal-header">
                                    <div>
                                        <h2>Issue New Book</h2>
                                        <p>
                                            Select a student and an available book.
                                        </p>
                                    </div>

                                    <button
                                        type="button"
                                        className="icon-btn"
                                        onClick={() => setShowForm(false)}
                                    >
                                        <X size={20} />
                                    </button>
                                </div>

                                {message && (
                                    <p className="books-message">{message}</p>
                                )}

                                <form onSubmit={handleIssue}>
                                    <label>Select Student</label>
                                    <select
                                        name="student_id"
                                        value={form.student_id}
                                        onChange={handleChange}
                                        required
                                    >
                                        <option value="">
                                            Choose a student
                                        </option>

                                        {students.map((student) => (
                                            <option
                                                key={student.id}
                                                value={student.id}
                                            >
                                                {student.name} ({student.email})
                                            </option>
                                        ))}
                                    </select>

                                    <label>Select Book</label>
                                    <select
                                        name="book_id"
                                        value={form.book_id}
                                        onChange={handleChange}
                                        required
                                    >
                                        <option value="">
                                            Choose an available book
                                        </option>

                                        {availableBooks.map((book) => (
                                            <option
                                                key={book.id}
                                                value={book.id}
                                            >
                                                {book.title} ({book.available} available)
                                            </option>
                                        ))}
                                    </select>

                                    <label>Due Date</label>
                                    <input
                                        type="date"
                                        name="due_date"
                                        min={getToday()}
                                        value={form.due_date}
                                        onChange={handleChange}
                                        required
                                    />

                                    <div className="modal-actions">
                                        <button
                                            type="button"
                                            className="secondary-btn"
                                            onClick={() => setShowForm(false)}
                                        >
                                            Cancel
                                        </button>

                                        <button
                                            type="submit"
                                            className="primary-btn"
                                            disabled={
                                                students.length === 0 ||
                                                availableBooks.length === 0
                                            }
                                        >
                                            Confirm Issue
                                        </button>
                                    </div>
                                </form>

                                {students.length === 0 && (
                                    <p className="books-message">
                                        Add a student before issuing a book.
                                    </p>
                                )}

                                {availableBooks.length === 0 && (
                                    <p className="books-message">
                                        No books are currently available.
                                    </p>
                                )}
                            </div>
                        </div>
                    )}

                    <footer className="dashboard-footer">
                        <span>
                            © 2026 LibraDesk. All rights reserved.
                        </span>
                        <span>Library Management System</span>
                    </footer>
                </div>
            </main>
        </div>
    );
}

export default Transactions;
