
import { useEffect, useState } from "react";
import axios from "axios";
import Swal from "sweetalert2";
import {
    Search,
    IndianRupee,
    Wallet,
    CircleDollarSign,
    CheckCircle,
    X,
} from "lucide-react";

import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";

const API = "http://localhost:5000/api";

function FineManagement({ onNavigate }) {
    const [fines, setFines] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);

    // Fetch fine records
    const fetchFines = async () => {
        try {
            const response = await axios.get(`${API}/fines`);
            setFines(response.data);
        } catch (error) {
            console.error("Error fetching fines:", error);

            Swal.fire({
                title: "Error",
                text: "Unable to load fine records.",
                icon: "error",
            });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchFines();
    }, []);

    // Calculate statistics
    const totalFines = fines.reduce(
        (total, item) => total + Number(item.fine_amount),
        0
    );

    const collectedFines = fines
        .filter((item) => item.payment_status === "Paid")
        .reduce(
            (total, item) => total + Number(item.fine_amount),
            0
        );

    const pendingFines = fines
        .filter((item) => item.payment_status === "Unpaid")
        .reduce(
            (total, item) => total + Number(item.fine_amount),
            0
        );

    // Search fines
    const filteredFines = fines.filter((item) =>
        `${item.student_name} ${item.book_title} ${item.payment_status}`
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    // Mark fine as paid
    const handlePayment = async (id) => {
        const result = await Swal.fire({
            title: "Confirm Payment?",
            text: "Mark this fine as paid?",
            icon: "question",
            showCancelButton: true,
            confirmButtonColor: "#4f46e5",
            cancelButtonColor: "#64748b",
            confirmButtonText: "Yes, Mark as Paid",
            cancelButtonText: "Cancel",
        });

        if (!result.isConfirmed) return;

        try {
            await axios.put(`${API}/fines/pay/${id}`);

            await fetchFines();

            Swal.fire({
                title: "Payment Recorded!",
                text: "Fine has been marked as paid.",
                icon: "success",
                confirmButtonColor: "#4f46e5",
            });
        } catch (error) {
            Swal.fire({
                title: "Payment Failed",
                text:
                    error.response?.data?.message ||
                    "Unable to update payment status.",
                icon: "error",
            });
        }
    };

    const formatDate = (date) => {
        if (!date) return "-";

        return new Date(date).toLocaleDateString("en-IN");
    };

    return (
        <div className="app-layout">
            <Sidebar
                onNavigate={onNavigate}
                activePage="fines"
            />

            <main className="main-content">
                <Navbar onNavigate={onNavigate} />

                <div className="dashboard-content">
                    <div className="page-heading">
                        <div>
                            <h1>Fine Management</h1>
                            <p>
                                Manage overdue fines and student payments.
                            </p>
                        </div>
                    </div>

                    {/* Fine Statistics */}
                    <div className="transaction-stats">

                        <div className="panel transaction-stat">
                            <div className="transaction-stat-icon">
                                <IndianRupee size={22} />
                            </div>
                            <div>
                                <p>Total Fines</p>
                                <h2>INR {totalFines.toFixed(2)}</h2>
                            </div>
                        </div>

                        <div className="panel transaction-stat">
                            <div className="transaction-stat-icon">
                                <Wallet size={22} />
                            </div>
                            <div>
                                <p>Collected Fines</p>
                                <h2>INR {collectedFines.toFixed(2)}</h2>
                            </div>
                        </div>

                        <div className="panel transaction-stat">
                            <div className="transaction-stat-icon overdue-icon">
                                <CircleDollarSign size={22} />
                            </div>
                            <div>
                                <p>Pending Fines</p>
                                <h2>INR {pendingFines.toFixed(2)}</h2>
                            </div>
                        </div>

                    </div>

                    {/* Fine Records */}
                    <section className="panel">
                        <div className="panel-header">
                            <div>
                                <h3>Fine Records ({fines.length})</h3>
                                <p>
                                    View and manage all student fine payments.
                                </p>
                            </div>

                            <div className="books-search">
                                <Search size={19} className="search-icon" />

                                <input
                                    type="text"
                                    placeholder="Search by student, book or payment status..."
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
                                        <th>OVERDUE DAYS</th>
                                        <th>FINE AMOUNT</th>
                                        <th>PAYMENT STATUS</th>
                                        <th>PAID DATE</th>
                                        <th>ACTION</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {loading ? (
                                        <tr>
                                            <td colSpan="7">
                                                Loading fine records...
                                            </td>
                                        </tr>
                                    ) : filteredFines.length === 0 ? (
                                        <tr>
                                            <td colSpan="7">
                                                No fine records found.
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredFines.map((item) => (
                                            <tr key={item.id}>
                                                <td>
                                                    {item.student_name}
                                                </td>

                                                <td>
                                                    {item.book_title}
                                                </td>

                                                <td>
                                                    {item.overdue_days} days
                                                </td>

                                                <td>
                                                    <strong>
                                                        INR {Number(item.fine_amount).toFixed(2)}
                                                    </strong>
                                                </td>

                                                <td>
                                                    <span
                                                        className={
                                                            item.payment_status === "Paid"
                                                                ? "status-badge returned"
                                                                : "status-badge overdue"
                                                        }
                                                    >
                                                        {item.payment_status}
                                                    </span>
                                                </td>

                                                <td>
                                                    {formatDate(item.paid_at)}
                                                </td>

                                                <td>
                                                    {item.payment_status === "Unpaid" ? (
                                                        <button
                                                            className="return-btn"
                                                            onClick={() =>
                                                                handlePayment(item.id)
                                                            }
                                                        >
                                                            <CheckCircle size={15} />
                                                            Mark as Paid
                                                        </button>
                                                    ) : (
                                                        <span>Completed</span>
                                                    )}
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

export default FineManagement;
