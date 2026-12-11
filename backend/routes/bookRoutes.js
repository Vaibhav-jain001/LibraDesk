
const express = require("express");
const router = express.Router();
const { db } = require("../config/db");
const { adminOnly } = require("../middleware/authMiddleware");

// Get all books - Admin and Staff
router.get("/", async (req, res) => {
    try {
        const [books] = await db.query("SELECT * FROM books");
        res.json(books);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Add a new book - Admin and Staff
router.post("/", async (req, res) => {
    try {
        const {
            title,
            author,
            isbn,
            category,
            quantity,
            shelf
        } = req.body;

        if (
            !title?.trim() ||
            !author?.trim() ||
            !isbn?.trim() ||
            !category?.trim()
        ) {
            return res.status(400).json({
                message: "Please fill in all required fields."
            });
        }

        if (!Number.isInteger(Number(quantity)) || Number(quantity) < 1) {
            return res.status(400).json({
                message: "Quantity must be at least 1."
            });
        }

        const sql = `
            INSERT INTO books
            (title, author, isbn, category, quantity, available, shelf)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `;

        const values = [
            title.trim(),
            author.trim(),
            isbn.trim(),
            category.trim(),
            Number(quantity),
            Number(quantity),
            shelf?.trim() || "Not Assigned"
        ];

        const [result] = await db.query(sql, values);

        res.status(201).json({
            message: "Book added successfully",
            bookId: result.insertId
        });

    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "This ISBN already exists."
            });
        }

        res.status(500).json({
            message: "Unable to add book.",
            error: error.message
        });
    }
});

// Update a book - Admin and Staff
router.put("/:id", async (req, res) => {
    const connection = await db.getConnection();

    try {
        const { title, author, isbn, category, quantity, shelf } = req.body;
        const bookId = req.params.id;

        if (
            !title?.trim() ||
            !author?.trim() ||
            !isbn?.trim() ||
            !category?.trim()
        ) {
            return res.status(400).json({
                message: "Please fill in all required fields."
            });
        }

        const newQuantity = Number(quantity);

        if (!Number.isInteger(newQuantity) || newQuantity < 1) {
            return res.status(400).json({
                message: "Quantity must be at least 1."
            });
        }

        await connection.beginTransaction();

        const [books] = await connection.query(
            "SELECT quantity, available FROM books WHERE id = ? FOR UPDATE",
            [bookId]
        );

        if (books.length === 0) {
            await connection.rollback();
            return res.status(404).json({
                message: "Book not found."
            });
        }

        const issuedCopies =
            books[0].quantity - books[0].available;

        const newAvailable = newQuantity - issuedCopies;

        if (newAvailable < 0) {
            await connection.rollback();
            return res.status(400).json({
                message: `At least ${issuedCopies} copies are currently issued. Quantity cannot be less than this.`
            });
        }

        await connection.query(
            `UPDATE books
             SET title = ?, author = ?, isbn = ?,
                 category = ?, quantity = ?, available = ?, shelf = ?
             WHERE id = ?`,
            [
                title.trim(),
                author.trim(),
                isbn.trim(),
                category.trim(),
                newQuantity,
                newAvailable,
                shelf?.trim() || "Not Assigned",
                bookId
            ]
        );

        await connection.commit();

        res.json({
            message: "Book updated successfully."
        });

    } catch (error) {
        await connection.rollback();

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "This ISBN already exists."
            });
        }

        res.status(500).json({
            message: error.message
        });

    } finally {
        connection.release();
    }
});

// Delete a book - Admin only
router.delete("/:id", adminOnly, async (req, res) => {
    try {
        const bookId = req.params.id;

        const [transactions] = await db.query(
            `SELECT id FROM transactions
             WHERE book_id = ? AND status = 'Issued'`,
            [bookId]
        );

        if (transactions.length > 0) {
            return res.status(409).json({
                message: "Cannot delete this book because it is currently issued."
            });
        }

        const [result] = await db.query(
            "DELETE FROM books WHERE id = ?",
            [bookId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Book not found."
            });
        }

        res.json({
            message: "Book deleted successfully."
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

module.exports = router;
