
const express = require("express");
const router = express.Router();
const { db } = require("../config/db");

// Get borrowed books of the logged-in member
router.get("/borrowed-books", async (req, res) => {
    try {
        // Only members can access this route
        if (req.user.role !== "member") {
            return res.status(403).json({
                message: "Access denied. Member permission required."
            });
        }

        // Find the member's student record using login email
        const [students] = await db.query(
            `SELECT id
             FROM students
             WHERE email = (
                 SELECT email FROM users WHERE id = ?
             )`,
            [req.user.id]
        );

        if (students.length === 0) {
            return res.status(404).json({
                message: "Member record not found."
            });
        }

        const studentId = students[0].id;

        // Fetch only currently issued books
        const [books] = await db.query(
            `SELECT
                t.id AS transaction_id,
                b.id AS book_id,
                b.title,
                b.author,
                b.category,
                t.issue_date,
                t.due_date,
                t.status
             FROM transactions t
             JOIN books b ON t.book_id = b.id
             WHERE t.student_id = ?
             AND t.status = 'Issued'
             ORDER BY t.id DESC`,
            [studentId]
        );

        res.json(books);

    } catch (error) {
        console.error("Borrowed books error:", error);

        res.status(500).json({
            message: "Unable to fetch borrowed books."
        });
    }
});

// Get fines of the logged-in member
router.get("/fines", async (req, res) => {
    try {
        if (req.user.role !== "member") {
            return res.status(403).json({
                message: "Access denied. Member permission required."
            });
        }

        const [fines] = await db.query(
            `SELECT
                f.id,
                b.title AS book_title,
                f.overdue_days,
                f.fine_amount,
                f.payment_status,
                f.paid_at
             FROM fines f
             JOIN books b ON f.book_id = b.id
             WHERE f.student_id = (
                 SELECT s.id
                 FROM students s
                 JOIN users u ON s.email = u.email
                 WHERE u.id = ?
             )
             ORDER BY f.id DESC`,
            [req.user.id]
        );

        res.json(fines);

    } catch (error) {
        console.error("Member fines error:", error);
        res.status(500).json({
            message: "Unable to fetch fines."
        });
    }
});

// Get reservations of logged-in member
router.get("/reservations", async (req, res) => {
    try {
        if (req.user.role !== "member") {
            return res.status(403).json({
                message: "Access denied. Member permission required."
            });
        }

        const [reservations] = await db.query(
            `SELECT
                r.id,
                b.title AS book_title,
                b.author,
                r.reservation_date,
                r.status
             FROM reservations r
             JOIN books b ON r.book_id = b.id
             WHERE r.student_id = (
                 SELECT s.id
                 FROM students s
                 JOIN users u ON s.email = u.email
                 WHERE u.id = ?
             )
             ORDER BY r.id DESC`,
            [req.user.id]
        );

        res.json(reservations);

    } catch (error) {
        console.error("Member reservations error:", error);
        res.status(500).json({
            message: "Unable to fetch reservations."
        });
    }
});

// Create a book reservation
router.post("/reservations", async (req, res) => {
    try {
        if (req.user.role !== "member") {
            return res.status(403).json({
                message: "Member permission required."
            });
        }

        const { book_id } = req.body;

        if (!book_id) {
            return res.status(400).json({
                message: "Book ID is required."
            });
        }

        const [students] = await db.query(
            `SELECT s.id
             FROM students s
             JOIN users u ON s.email = u.email
             WHERE u.id = ?`,
            [req.user.id]
        );

        if (students.length === 0) {
            return res.status(404).json({
                message: "Member record not found."
            });
        }

        const studentId = students[0].id;

        const [books] = await db.query(
            "SELECT id, available FROM books WHERE id = ?",
            [book_id]
        );

        if (books.length === 0) {
            return res.status(404).json({
                message: "Book not found."
            });
        }

        if (books[0].available > 0) {
            return res.status(400).json({
                message: "This book is currently available. Please ask staff to issue it."
            });
        }

        const [existing] = await db.query(
            `SELECT id FROM reservations
             WHERE student_id = ?
             AND book_id = ?
             AND status IN ('Pending', 'Approved')`,
            [studentId, book_id]
        );

        if (existing.length > 0) {
            return res.status(409).json({
                message: "You already have an active reservation for this book."
            });
        }

        const [result] = await db.query(
            `INSERT INTO reservations (student_id, book_id)
             VALUES (?, ?)`,
            [studentId, book_id]
        );

        res.status(201).json({
            message: "Book reserved successfully.",
            reservationId: result.insertId
        });

    } catch (error) {
        console.error("Create reservation error:", error);
        res.status(500).json({
            message: "Unable to reserve book."
        });
    }
});

module.exports = router;
