import Swal from "sweetalert2";
import { useEffect, useState } from "react";
import axios from "axios";
import { Check, X, RefreshCw } from "lucide-react";

import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";

function Reservations({ onNavigate, currentUser, onLogout }) {
    const [reservations, setReservations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");

    const fetchReservations = async () => {
        try {
            const token = localStorage.getItem("token");

            const response = await axios.get(
                "http://localhost:5000/api/reservations",
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            setReservations(response.data);
        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                "Unable to fetch reservations."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchReservations();
    }, []);

    const updateStatus = async (id, status) => {
        try {
            const token = localStorage.getItem("token");

            const response = await axios.patch(
                `http://localhost:5000/api/reservations/${id}/status`,
                { status },
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            await fetchReservations();

            Swal.fire({
                icon: "success",
                title: status === "Approved" ? "Approved!" : "Cancelled!",
                text: response.data.message,
                confirmButtonColor: "#3085d6"
            });

        } catch (error) {
            Swal.fire({
                icon: "error",
                title: "Operation Failed",
                text: error.response?.data?.message ||
                    "Unable to update reservation."
            });
        }
    };

    return (
        <div className="app-layout">

            <Sidebar
                onNavigate={onNavigate}
                activePage="reservations"
                currentUser={currentUser}
                onLogout={onLogout}
            />

            <main className="main-content">

                <Navbar
                    onNavigate={onNavigate}
                    currentUser={currentUser}
                />

                <div className="dashboard-content">

                    <div className="page-heading">
                        <div>
                            <h1>Reservation Management</h1>
                            <p>
                                Manage book reservations made by library members.
                            </p>
                        </div>

                        <button
                            className="secondary-btn"
                            onClick={fetchReservations}
                            disabled={loading}
                        >
                            <RefreshCw size={17} />
                            Refresh
                        </button>
                    </div>

                    {message && (
                        <p className="error-message">{message}</p>
                    )}

                    <section className="panel transactions-panel">

                        {loading ? (
                            <p>Loading reservations...</p>
                        ) : reservations.length === 0 ? (
                            <p>No reservations found.</p>
                        ) : (
                            <div className="table-wrapper">
                                <table>
                                    <thead>
                                        <tr>
                                            <th>ID</th>
                                            <th>MEMBER</th>
                                            <th>EMAIL</th>
                                            <th>BOOK TITLE</th>
                                            <th>AUTHOR</th>
                                            <th>DATE</th>
                                            <th>STATUS</th>
                                            <th>ACTIONS</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {reservations.map((reservation) => (
                                            <tr key={reservation.id}>
                                                <td>{reservation.id}</td>
                                                <td>{reservation.member_name}</td>
                                                <td>{reservation.member_email}</td>
                                                <td>{reservation.book_title}</td>
                                                <td>{reservation.author}</td>
                                                <td>
                                                    {new Date(
                                                        reservation.reservation_date
                                                    ).toLocaleDateString("en-IN")}
                                                </td>
                                                <td>
                                                    <span className={`status-badge ${reservation.status.toLowerCase()}`}>
                                                        {reservation.status}
                                                    </span>
                                                </td>
                                                <td>
                                                    {reservation.status === "Pending" ? (
                                                        <div className="reservation-actions">
                                                            <button
                                                                className="primary-btn"
                                                                onClick={() =>
                                                                    updateStatus(
                                                                        reservation.id,
                                                                        "Approved"
                                                                    )
                                                                }
                                                            >
                                                                <Check size={15} />
                                                                Approve
                                                            </button>

                                                            <button
                                                                className="secondary-btn"
                                                                onClick={() =>
                                                                    updateStatus(
                                                                        reservation.id,
                                                                        "Cancelled"
                                                                    )
                                                                }
                                                            >
                                                                <X size={15} />
                                                                Cancel
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        "-"
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                    </section>

                </div>
            </main>
        </div>
    );
}

export default Reservations;
