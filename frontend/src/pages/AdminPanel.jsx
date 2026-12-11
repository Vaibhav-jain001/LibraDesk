
import { useEffect, useState } from "react";
import axios from "axios";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import {
    ShieldCheck,
    Users,
    LockKeyhole,
    Plus,
    X,
    Trash2
} from "lucide-react";

const API_URL = "http://localhost:5000/api/auth";

function AdminPanel({ onNavigate, currentUser, onLogout }) {
    const [staff, setStaff] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [message, setMessage] = useState("");

    const [formData, setFormData] = useState({
        name: "",
        email: "",
        password: ""
    });

    const token = localStorage.getItem("token");

    const fetchStaff = async () => {
        try {
            const response = await axios.get(`${API_URL}/staff`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            setStaff(response.data);
        } catch (error) {
            setMessage(
                error.response?.data?.message || "Failed to load staff."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (currentUser?.role === "admin") {
            fetchStaff();
        }
    }, []);

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    // Create Staff Account
    const handleAddStaff = async (e) => {
        e.preventDefault();
        setMessage("");

        try {
            await axios.post(`${API_URL}/staff`, formData, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            setMessage("Staff account created successfully!");

            setFormData({
                name: "",
                email: "",
                password: ""
            });

            setShowForm(false);
            await fetchStaff();

        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                "Failed to create staff account."
            );
        }
    };

    // Delete Staff Account
    const handleDeleteStaff = async (id) => {
        const confirmDelete = window.confirm(
            "Are you sure you want to delete this staff account?"
        );

        if (!confirmDelete) {
            return;
        }

        setMessage("");

        try {
            await axios.delete(`${API_URL}/staff/${id}`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            setMessage("Staff account deleted successfully!");

            await fetchStaff();

        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                "Failed to delete staff account."
            );
        }
    };

    if (currentUser?.role !== "admin") {
        return <h2>Access denied. Admin permission required.</h2>;
    }

    return (
        <div className="app-layout">
            <Sidebar
                onNavigate={onNavigate}
                activePage="admin"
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
                            <h1>Admin Panel</h1>
                            <p>Manage your library system and staff access.</p>
                        </div>
                    </div>

                    <section className="stats-grid">
                        <div className="panel">
                            <ShieldCheck size={30} />
                            <h3>Administrator</h3>
                            <p>{currentUser.name}</p>
                            <span>Full system access</span>
                        </div>

                        <div className="panel">
                            <Users size={30} />
                            <h3>Staff Management</h3>
                            <p>{staff.length} Staff Accounts</p>
                            <span>Manage staff members</span>
                        </div>

                        <div className="panel">
                            <LockKeyhole size={30} />
                            <h3>Access Control</h3>
                            <p>Role-based permissions</p>
                            <span>Admin and Staff roles enabled</span>
                        </div>
                    </section>

                    <section className="panel staff-panel">
                        <div className="panel-header">
                            <div>
                                <h3>Staff Management</h3>
                                <p>View, create and delete staff accounts</p>
                            </div>

                            <button
                                className="primary-btn"
                                onClick={() => {
                                    setMessage("");
                                    setShowForm(!showForm);
                                }}
                            >
                                {showForm ? <X size={16} /> : <Plus size={16} />}
                                {showForm ? "Close" : "Add Staff"}
                            </button>
                        </div>

                        {message && (
                            <p className="staff-message">{message}</p>
                        )}

                        {showForm && (
                            <form
                                className="staff-form"
                                onSubmit={handleAddStaff}
                            >
                                <input
                                    type="text"
                                    name="name"
                                    placeholder="Staff Name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    required
                                />

                                <input
                                    type="email"
                                    name="email"
                                    placeholder="Staff Email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    required
                                />

                                <input
                                    type="password"
                                    name="password"
                                    placeholder="Password (minimum 6 characters)"
                                    value={formData.password}
                                    onChange={handleChange}
                                    minLength={6}
                                    required
                                />

                                <button type="submit" className="primary-btn">
                                    Create Staff Account
                                </button>
                            </form>
                        )}

                        <div className="table-wrapper">
                            <table>
                                <thead>
                                    <tr>
                                        <th>ID</th>
                                        <th>STAFF NAME</th>
                                        <th>EMAIL</th>
                                        <th>ROLE</th>
                                        <th>CREATED</th>
                                        <th>ACTION</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {loading ? (
                                        <tr>
                                            <td colSpan="6">Loading staff...</td>
                                        </tr>
                                    ) : staff.length === 0 ? (
                                        <tr>
                                            <td colSpan="6">
                                                No staff accounts found.
                                            </td>
                                        </tr>
                                    ) : (
                                        staff.map((member) => (
                                            <tr key={member.id}>
                                                <td>{member.id}</td>
                                                <td>{member.name}</td>
                                                <td>{member.email}</td>
                                                <td>
                                                    <span className="status-badge issued">
                                                        {member.role}
                                                    </span>
                                                </td>
                                                <td>
                                                    {member.created_at
                                                        ? new Date(member.created_at).toLocaleDateString()
                                                        : "-"}
                                                </td>
                                                <td>
                                                    <button
                                                        className="delete-btn"
                                                        onClick={() =>
                                                            handleDeleteStaff(member.id)
                                                        }
                                                    >
                                                        <Trash2 size={14} />
                                                        Delete
                                                    </button>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </section>
                </div>
            </main>
        </div>
    );
}

export default AdminPanel;
