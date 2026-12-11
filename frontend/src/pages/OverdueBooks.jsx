
import { useEffect, useState } from "react";
import axios from "axios";
import Swal from "sweetalert2";

import {
    Search,
    Clock,
    AlertTriangle,
    RotateCcw,
    X,
} from "lucide-react";

import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";

const API = "http://localhost:5000/api";
const FINE_PER_DAY = 5;

function OverdueBooks({ onNavigate }) {
    const [transactions, setTransactions] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");

    // Fetch transactions
    const fetchTransactions = async () => {
        try {
            const response = await axios.get(`${API}/transactions`);
            setTransactions(response.data);
            setMessage("");
        } catch (error) {
            console.error("Error fetching transactions:", error);
            setMessage("Unable to load overdue records.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTransactions();
    }, []);

    // Get today's date without time
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Calculate overdue books and fines
    const overdueBooks = transactions
        .filter((transaction) => {
            if (transaction.status !== "Issued") return false;

            const dueDate = new Date(transaction.due_date);
            dueDate.setHours(0, 0, 0, 0);

            return dueDate < today;
        })
        .map((transaction) => {
            const dueDate = new Date(transaction.due_date);
            dueDate.setHours(0, 0, 0, 0);

            const daysOverdue = Math.floor(
                (today - dueDate) / (1000 * 60 * 60 * 24)
            );

            return {
                ...transaction,
                daysOverdue,
                fine: daysOverdue * FINE_PER_DAY,
            };
        });

    // Calculate total pending fine
    const totalPendingFine = overdueBooks.reduce(
        (total, item) => total + item.fine,
        0
    );

    // Search overdue records
    const filteredBooks = overdueBooks.filter((item) =>
        `${item.student_name} ${item.book_title}`
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    // Return overdue book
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
            await axios.put(`${API}/transactions/return/${id}`);

            await fetchTransactions();

            Swal.fire({
                title: "Book Returned!",
                text: "The book has been returned successfully.",
                icon: "success",
                confirmButtonColor: "#4f46e5",
            });
        } catch (error) {
            Swal.fire({
                title: "Return Failed",
                text:
                    error.response?.data?.message ||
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

    return (
        <div className="app-layout">
            <Sidebar
                onNavigate={onNavigate}
                activePage="overdue"
            />

            <main className="main-content">
                <Navbar onNavigate={onNavigate} />

                <div className="dashboard-content">
                    <div className="page-heading">
                        <div>
                            <h1>Overdue Books</h1>
                            <p>
                                Track books that have passed their return deadlines.
                            </p>
                        </div>
                    </div>

                    {message && (
                        <p className="books-message">{message}</p>
                    )}

                    {/* Overdue Statistics */}
                    <div className="transaction-stats">
                        <div className="panel transaction-stat">
                            <div className="transaction-stat-icon overdue-icon">
                                <AlertTriangle size={22} />
                            </div>
                            <div>
                                <p>Total Overdue Books</p>
                                <h2>{overdueBooks.length}</h2>
                            </div>
                        </div>

                        <div className="panel transaction-stat">
                            <div className="transaction-stat-icon">
                                <Clock size={22} />
                            </div>
                            <div>
                                <p>Pending Returns</p>
                                <h2>{overdueBooks.length}</h2>
                            </div>
                        </div>

                        <div className="panel transaction-stat">
                            <div className="transaction-stat-icon overdue-icon">
                                <AlertTriangle size={22} />
                            </div>
                            <div>
                                <p>Total Pending Fine</p>
                                <h2>INR {totalPendingFine.toFixed(2)}</h2>
                            </div>
                        </div>
                    </div>

                    {/* Overdue Table */}
                    <section className="panel">
                        <div className="panel-header">
                            <div>
                                <h3>Overdue Records</h3>
                                <p>
                                    Books that need immediate attention.
                                </p>
                            </div>

                            <div className="books-search">
                                <Search size={19} className="search-icon" />

                                <input
                                    type="text"
                                    placeholder="Search by student or book title..."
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
                                        <th>STUDENT</th>
                                        <th>BOOK TITLE</th>
                                        <th>ISSUE DATE</th>
                                        <th>DUE DATE</th>
                                        <th>DAYS OVERDUE</th>
                                        <th>FINE (INR)</th>
                                        <th>ACTION</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {loading ? (
                                        <tr>
                                            <td colSpan="7">
                                                Loading overdue records...
                                            </td>
                                        </tr>
                                    ) : filteredBooks.length === 0 ? (
                                        <tr>
                                            <td colSpan="7">
                                                No overdue books found.
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredBooks.map((item) => (
                                            <tr key={item.id}>
                                                <td>{item.student_name}</td>
                                                <td>{item.book_title}</td>

                                                <td>
                                                    {formatDate(item.issue_date)}
                                                </td>

                                                <td>
                                                    {formatDate(item.due_date)}
                                                </td>

                                                <td>
                                                    <span className="overdue-days">
                                                        {item.daysOverdue} days
                                                    </span>
                                                </td>

                                                <td>
                                                    <strong>
                                                        INR {item.fine.toFixed(2)}
                                                    </strong>
                                                </td>

                                                <td>
                                                    <button
                                                        className="return-btn"
                                                        onClick={() =>
                                                            handleReturn(item.id)
                                                        }
                                                    >
                                                        <RotateCcw size={15} />
                                                        Return
                                                    </button>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </section>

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

export default OverdueBooks;
