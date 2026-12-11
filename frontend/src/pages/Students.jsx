
import { useEffect, useState } from "react";
import axios from "axios";
import Swal from "sweetalert2";

import {
    Plus,
    Search,
    Edit,
    Trash2,
    Users,
    X,
} from "lucide-react";

import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";

const API = "http://localhost:5000/api/students";

function Students({ onNavigate }) {
    const [students, setStudents] = useState([]);
    const [search, setSearch] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");

    const initialForm = {
        name: "",
        email: "",
        phone: "",
        department: "",
    };

    const [form, setForm] = useState(initialForm);

    // Fetch all students
    const fetchStudents = async () => {
        try {
            const response = await axios.get(API);
            setStudents(response.data);
        } catch (error) {
            console.error("Error fetching students:", error);
            setMessage("Unable to load students.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchStudents();
    }, []);

    // Handle form inputs
    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value,
        });
    };

    // Open add form
    const openAddForm = () => {
        setEditingId(null);
        setForm(initialForm);
        setMessage("");
        setShowForm(true);
    };

    // Open edit form
    const handleEdit = (student) => {
        setEditingId(student.id);

        setForm({
            name: student.name,
            email: student.email,
            phone: student.phone || "",
            department: student.department || "",
        });

        setMessage("");
        setShowForm(true);
    };

    // Add or update student
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (
            !form.name.trim() ||
            !form.email.trim() ||
            !form.department.trim()
        ) {
            setMessage("Please fill in all required fields.");
            return;
        }

        // Validate email format
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(form.email.trim())) {
            setMessage("Please enter a valid email address.");
            return;
        }

        // Validate phone number if provided
        if (form.phone && !/^[0-9]{10}$/.test(form.phone.trim())) {
            setMessage("Phone number must contain exactly 10 digits.");
            return;
        }

        try {
            const studentData = {
                name: form.name.trim(),
                email: form.email.trim().toLowerCase(),
                phone: form.phone.trim(),
                department: form.department.trim(),
            };

            if (editingId) {
                await axios.put(`${API}/${editingId}`, studentData);
                setMessage("Student updated successfully!");
            } else {
                await axios.post(API, studentData);
                setMessage("Student added successfully!");
            }

            setShowForm(false);
            setForm(initialForm);
            setEditingId(null);

            await fetchStudents();

        } catch (error) {
            if (error.response?.status === 409) {
                setMessage("This email is already registered.");
            } else {
                setMessage(
                    error.response?.data?.message ||
                    "Unable to save student. Please try again."
                );
            }
        }
    };

    // Delete student
    const handleDelete = async (id) => {
        const result = await Swal.fire({
            title: "Are you sure?",
            text: "You won't be able to undo this action!",
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#dc2626",
            cancelButtonColor: "#64748b",
            confirmButtonText: "Yes, delete it!",
            cancelButtonText: "Cancel",
        });

        if (!result.isConfirmed) return;

        try {
            await axios.delete(`${API}/${id}`);

            await fetchStudents();

            Swal.fire({
                title: "Deleted!",
                text: "Student deleted successfully.",
                icon: "success",
                confirmButtonColor: "#4f46e5",
            });

        } catch (error) {
            Swal.fire({
                title: "Cannot Delete Student",
                text: error.response?.data?.message ||
                    "Unable to delete student.",
                icon: "error",
                confirmButtonColor: "#4f46e5",
            });
        }
    };

    // Search students
    const filteredStudents = students.filter((student) =>
        `${student.name} ${student.email} ${student.phone} ${student.department}`
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    return (
        <div className="app-layout">
            <Sidebar
                onNavigate={onNavigate}
                activePage="students"
            />

            <main className="main-content">
                <Navbar onNavigate={onNavigate} />

                <div className="dashboard-content">
                    <div className="page-heading">
                        <div>
                            <h1>Students Management</h1>
                            <p>
                                Manage registered students and their information.
                            </p>
                        </div>

                        <button
                            className="primary-btn"
                            onClick={openAddForm}
                        >
                            <Plus size={18} />
                            Add New Student
                        </button>
                    </div>

                    {message && (
                        <p className="books-message">{message}</p>
                    )}

                    <section className="panel">
                        <div className="panel-header">
                            <div>
                                <h3>All Students ({students.length})</h3>
                                <p>Manage your registered student records.</p>
                            </div>

                            <div className="books-search">
                                <Search size={19} className="search-icon" />

                                <input
                                    type="text"
                                    placeholder="Search by name, email, phone or department..."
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
                                        <th>EMAIL</th>
                                        <th>PHONE</th>
                                        <th>DEPARTMENT</th>
                                        <th>JOINED DATE</th>
                                        <th>ACTIONS</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {loading ? (
                                        <tr>
                                            <td colSpan="6">
                                                Loading students...
                                            </td>
                                        </tr>
                                    ) : filteredStudents.length === 0 ? (
                                        <tr>
                                            <td colSpan="6">
                                                No students found.
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredStudents.map((student) => (
                                            <tr key={student.id}>
                                                <td>
                                                    <div className="student-cell">
                                                        <Users size={19} />
                                                        <strong>
                                                            {student.name}
                                                        </strong>
                                                    </div>
                                                </td>

                                                <td>{student.email}</td>
                                                <td>{student.phone || "-"}</td>
                                                <td>{student.department || "-"}</td>

                                                <td>
                                                    {student.created_at
                                                        ? new Date(
                                                            student.created_at
                                                        ).toLocaleDateString()
                                                        : "-"}
                                                </td>

                                                <td>
                                                    <div className="book-actions">
                                                        <button
                                                            className="icon-btn"
                                                            title="Edit student"
                                                            onClick={() =>
                                                                handleEdit(student)
                                                            }
                                                        >
                                                            <Edit size={17} />
                                                        </button>

                                                        <button
                                                            className="icon-btn delete-btn"
                                                            title="Delete student"
                                                            onClick={() =>
                                                                handleDelete(student.id)
                                                            }
                                                        >
                                                            <Trash2 size={17} />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </section>

                    {/* Add / Edit Student Modal */}
                    {showForm && (
                        <div className="modal-overlay">
                            <div className="book-modal">
                                <div className="modal-header">
                                    <div>
                                        <h2>
                                            {editingId
                                                ? "Edit Student"
                                                : "Add New Student"}
                                        </h2>

                                        <p>
                                            Enter the student information below.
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

                                <form onSubmit={handleSubmit}>
                                    <label>Full Name</label>
                                    <input
                                        name="name"
                                        value={form.name}
                                        onChange={handleChange}
                                        placeholder="Enter student name"
                                        required
                                    />

                                    <label>Email Address</label>
                                    <input
                                        type="email"
                                        name="email"
                                        value={form.email}
                                        onChange={handleChange}
                                        placeholder="student@example.com"
                                        required
                                    />

                                    <label>Phone Number</label>
                                    <input
                                        type="tel"
                                        name="phone"
                                        value={form.phone}
                                        onChange={handleChange}
                                        placeholder="Enter phone number"
                                    />

                                    <label>Department</label>
                                    <input
                                        name="department"
                                        value={form.department}
                                        onChange={handleChange}
                                        placeholder="Enter department"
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
                                        >
                                            {editingId
                                                ? "Update Student"
                                                : "Save Student"}
                                        </button>
                                    </div>
                                </form>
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

export default Students;
