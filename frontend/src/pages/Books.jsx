
import { useEffect, useState } from "react";
import axios from "axios";
import Swal from "sweetalert2";
import {
    Plus,
    Search,
    Edit,
    Trash2,
    BookOpen,
    X,
} from "lucide-react";

import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";

const API = "http://localhost:5000/api/books";

function Books({ onNavigate }) {
    const [books, setBooks] = useState([]);
    const [search, setSearch] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");

    const initialForm = {
        title: "",
        author: "",
        isbn: "",
        category: "",
        quantity: 1,
        shelf: "",
    };

    const [form, setForm] = useState(initialForm);

    // Fetch all books
    const fetchBooks = async () => {
        try {
            const response = await axios.get(API);
            setBooks(response.data);
        } catch (error) {
            console.error("Error fetching books:", error);
            setMessage("Unable to load books.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchBooks();
    }, []);

    // Handle input changes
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
        setShowForm(true);
        setMessage("");
    };

    // Open edit form
    const handleEdit = (book) => {
        setEditingId(book.id);

        setForm({
            title: book.title,
            author: book.author,
            isbn: book.isbn,
            category: book.category,
            quantity: book.quantity,
            shelf: book.shelf,
        });

        setShowForm(true);
        setMessage("");
    };

    // Add or update book
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (
            !form.title.trim() ||
            !form.author.trim() ||
            !form.isbn.trim() ||
            !form.category.trim()
        ) {
            setMessage("Please fill in all required fields.");
            return;
        }

        const quantity = Number(form.quantity);

        if (!Number.isInteger(quantity) || quantity < 1) {
            setMessage("Quantity must be at least 1.");
            return;
        }

        try {
            const bookData = {
                ...form,
                title: form.title.trim(),
                author: form.author.trim(),
                isbn: form.isbn.trim(),
                category: form.category.trim(),
                shelf: form.shelf.trim(),
                quantity,
            };

            if (editingId) {
                await axios.put(`${API}/${editingId}`, bookData);
                setMessage("Book updated successfully!");
            } else {
                await axios.post(API, bookData);
                setMessage("Book added successfully!");
            }

            setShowForm(false);
            setForm(initialForm);
            setEditingId(null);

            await fetchBooks();

        } catch (error) {
            if (error.response?.status === 409) {
                setMessage(
                    "This ISBN already exists. Please use a different ISBN."
                );
            } else {
                setMessage(
                    error.response?.data?.message ||
                    "Unable to save book. Please try again."
                );
            }
        }
    };

    // Delete book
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

            await fetchBooks();

            Swal.fire({
                title: "Deleted!",
                text: "Book deleted successfully.",
                icon: "success",
                confirmButtonColor: "#4f46e5",
            });

        } catch (error) {
            Swal.fire({
                title: "Cannot Delete Book",
                text: error.response?.data?.message ||
                    "Unable to delete book.",
                icon: "error",
                confirmButtonColor: "#4f46e5",
            });
        }
    };

    // Search books
    const filteredBooks = books.filter((book) =>
        `${book.title} ${book.author} ${book.isbn} ${book.category}`
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    return (
        <div className="app-layout">
            <Sidebar onNavigate={onNavigate} activePage="books" />

            <main className="main-content">
                <Navbar onNavigate={onNavigate} />

                <div className="dashboard-content">
                    <div className="page-heading">
                        <div>
                            <h1>Books Management</h1>
                            <p>Manage your library books and inventory.</p>
                        </div>

                        <button
                            className="primary-btn"
                            onClick={openAddForm}
                        >
                            <Plus size={18} />
                            Add New Book
                        </button>
                    </div>

                    {message && (
                        <p className="books-message">{message}</p>
                    )}

                    <section className="panel">
                        <div className="panel-header">
                            <div>
                                <h3>All Books ({books.length})</h3>
                                <p>Manage your complete book collection.</p>
                            </div>

                            <div className="books-search">
                                <Search size={19} className="search-icon" />

                                <input
                                    type="text"
                                    placeholder="Search by title, author, ISBN or category..."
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
                                        <th>BOOK</th>
                                        <th>AUTHOR</th>
                                        <th>ISBN</th>
                                        <th>CATEGORY</th>
                                        <th>QUANTITY</th>
                                        <th>AVAILABLE</th>
                                        <th>SHELF</th>
                                        <th>ACTIONS</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {loading ? (
                                        <tr>
                                            <td colSpan="8">
                                                Loading books...
                                            </td>
                                        </tr>
                                    ) : filteredBooks.length === 0 ? (
                                        <tr>
                                            <td colSpan="8">
                                                No books found.
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredBooks.map((book) => (
                                            <tr key={book.id}>
                                                <td>
                                                    <div className="student-cell">
                                                        <BookOpen size={20} />
                                                        <strong>
                                                            {book.title}
                                                        </strong>
                                                    </div>
                                                </td>

                                                <td>{book.author}</td>
                                                <td>{book.isbn}</td>
                                                <td>{book.category}</td>
                                                <td>{book.quantity}</td>
                                                <td>{book.available}</td>
                                                <td>{book.shelf}</td>

                                                <td>
                                                    <div className="book-actions">
                                                        <button
                                                            className="icon-btn"
                                                            title="Edit book"
                                                            onClick={() =>
                                                                handleEdit(book)
                                                            }
                                                        >
                                                            <Edit size={17} />
                                                        </button>

                                                        <button
                                                            className="icon-btn delete-btn"
                                                            title="Delete book"
                                                            onClick={() =>
                                                                handleDelete(book.id)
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

                    {/* Add / Edit Book Modal */}
                    {showForm && (
                        <div className="modal-overlay">
                            <div className="book-modal">
                                <div className="modal-header">
                                    <div>
                                        <h2>
                                            {editingId
                                                ? "Edit Book"
                                                : "Add New Book"}
                                        </h2>

                                        <p>
                                            Enter the book information below.
                                        </p>

                                        {message && (
                                            <p className="books-message">
                                                {message}
                                            </p>
                                        )}
                                    </div>

                                    <button
                                        className="icon-btn"
                                        onClick={() => setShowForm(false)}
                                    >
                                        <X size={20} />
                                    </button>
                                </div>

                                <form onSubmit={handleSubmit}>
                                    <label>Book Title</label>
                                    <input
                                        name="title"
                                        value={form.title}
                                        onChange={handleChange}
                                        required
                                        placeholder="Enter book title"
                                    />

                                    <label>Author</label>
                                    <input
                                        name="author"
                                        value={form.author}
                                        onChange={handleChange}
                                        required
                                        placeholder="Enter author name"
                                    />

                                    <label>ISBN</label>
                                    <input
                                        name="isbn"
                                        value={form.isbn}
                                        onChange={handleChange}
                                        required
                                        placeholder="Enter ISBN"
                                    />

                                    <label>Category</label>
                                    <input
                                        name="category"
                                        value={form.category}
                                        onChange={handleChange}
                                        required
                                        placeholder="Enter category"
                                    />

                                    <label>Quantity</label>
                                    <input
                                        type="number"
                                        name="quantity"
                                        min="1"
                                        step="1"
                                        value={form.quantity}
                                        onChange={handleChange}
                                        required
                                    />

                                    <label>Shelf Location</label>
                                    <input
                                        name="shelf"
                                        value={form.shelf}
                                        onChange={handleChange}
                                        placeholder="Example: A-101"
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
                                                ? "Update Book"
                                                : "Save Book"}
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

export default Books;
