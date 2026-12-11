const express = require("express");
const router = express.Router();
const { db } = require("../config/db");

// Issue a book
router.post("/issue", async (req, res) => {
    const connection = await db.getConnection();

    try {
        const { student_id, book_id, due_date } = req.body;

        await connection.beginTransaction();

        const [books] = await connection.query(
            "SELECT available FROM books WHERE id = ? FOR UPDATE",
            [book_id]
        );

        if (books.length === 0 || books[0].available <= 0) {
            await connection.rollback();
            return res.status(400).json({
                message: "Book not available"
            });
        }

        const [result] = await connection.query(
            `INSERT INTO transactions
             (student_id, book_id, issue_date, due_date)
             VALUES (?, ?, CURDATE(), ?)`,
            [student_id, book_id, due_date]
        );

        await connection.query(
            "UPDATE books SET available = available - 1 WHERE id = ?",
            [book_id]
        );

        await connection.commit();

        res.status(201).json({
            message: "Book issued successfully",
            transactionId: result.insertId
        });

    } catch (error) {
        await connection.rollback();
        res.status(500).json({ message: error.message });
    } finally {
        connection.release();
    }
});


// Issue an approved reservation
router.post("/issue-reservation/:id", async (req, res) => {
    const connection = await db.getConnection();

    try {
        const reservationId = req.params.id;
        const { due_date } = req.body;

        if (!due_date) {
            return res.status(400).json({
                message: "Due date is required."
            });
        }

        await connection.beginTransaction();

        // Lock and fetch the reservation
        const [reservations] = await connection.query(
            `SELECT
                r.id,
                r.student_id,
                r.book_id,
                r.status,
                b.available
             FROM reservations r
             JOIN books b ON r.book_id = b.id
             WHERE r.id = ?
             FOR UPDATE`,
            [reservationId]
        );

        if (reservations.length === 0) {
            await connection.rollback();
            return res.status(404).json({
                message: "Reservation not found."
            });
        }

        const reservation = reservations[0];

        if (reservation.status !== "Approved") {
            await connection.rollback();
            return res.status(400).json({
                message: "Only approved reservations can be issued."
            });
        }

        if (reservation.available <= 0) {
            await connection.rollback();
            return res.status(400).json({
                message: "Book is currently unavailable."
            });
        }

        // Create the issue transaction
        const [result] = await connection.query(
            `INSERT INTO transactions
             (student_id, book_id, issue_date, due_date)
             VALUES (?, ?, CURDATE(), ?)`,
            [
                reservation.student_id,
                reservation.book_id,
                due_date
            ]
        );

        // Decrease available book quantity
        await connection.query(
            "UPDATE books SET available = available - 1 WHERE id = ?",
            [reservation.book_id]
        );

        // Mark reservation as completed
        await connection.query(
            "UPDATE reservations SET status = 'Completed' WHERE id = ?",
            [reservationId]
        );

        await connection.commit();

        res.status(201).json({
            message: "Reserved book issued successfully.",
            transactionId: result.insertId
        });

    } catch (error) {
        await connection.rollback();

        console.error("Issue reservation error:", error);

        res.status(500).json({
            message: "Unable to issue reserved book."
        });

    } finally {
        connection.release();
    }
});


// Return a book and save its fine
router.put("/return/:id", async (req, res) => {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const [transactions] = await connection.query(
            `SELECT
                book_id,
                student_id,
                status,
                DATEDIFF(CURDATE(), due_date) AS overdue_days
             FROM transactions
             WHERE id = ?
             FOR UPDATE`,
            [req.params.id]
        );

        if (transactions.length === 0) {
            await connection.rollback();
            return res.status(404).json({
                message: "Transaction not found."
            });
        }

        const transaction = transactions[0];

        if (transaction.status === "Returned") {
            await connection.rollback();
            return res.status(400).json({
                message: "Book already returned."
            });
        }

        const overdueDays = Math.max(
            0,
            Number(transaction.overdue_days)
        );

        const fineAmount = overdueDays * 5;

        // Save fine only if the book is overdue
        if (overdueDays > 0) {
            await connection.query(
                `INSERT INTO fines
                (transaction_id, student_id, book_id,
                 overdue_days, fine_amount, payment_status)
                 VALUES (?, ?, ?, ?, ?, 'Unpaid')`,
                [
                    req.params.id,
                    transaction.student_id,
                    transaction.book_id,
                    overdueDays,
                    fineAmount
                ]
            );
        }

        // Mark transaction as returned
        await connection.query(
            `UPDATE transactions
             SET status = 'Returned',
                 return_date = CURDATE()
             WHERE id = ?`,
            [req.params.id]
        );

        // Increase available book quantity
        await connection.query(
            "UPDATE books SET available = available + 1 WHERE id = ?",
            [transaction.book_id]
        );

        await connection.commit();

        res.json({
            message: "Book returned successfully.",
            overdueDays,
            fineAmount,
            paymentStatus: overdueDays > 0 ? "Unpaid" : "No Fine"
        });

    } catch (error) {
        await connection.rollback();

        res.status(500).json({
            message: error.message
        });

    } finally {
        connection.release();
    }
});


// View all transactions
router.get("/", async (req, res) => {
    try {
        const [transactions] = await db.query(`
            SELECT t.*, s.name AS student_name, b.title AS book_title
            FROM transactions t
            JOIN students s ON t.student_id = s.id
            JOIN books b ON t.book_id = b.id
            ORDER BY t.id DESC
        `);

        res.json(transactions);

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;