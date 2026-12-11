
const express = require("express");
const router = express.Router();
const { db } = require("../config/db");

// Get all fines
router.get("/", async (req, res) => {
    try {
        const [fines] = await db.query(`
            SELECT
                f.*,
                s.name AS student_name,
                s.email AS student_email,
                b.title AS book_title
            FROM fines f
            JOIN students s ON f.student_id = s.id
            JOIN books b ON f.book_id = b.id
            ORDER BY f.id DESC
        `);

        res.json(fines);

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

// Mark fine as paid
router.put("/pay/:id", async (req, res) => {
    try {
        const [result] = await db.query(
            `UPDATE fines
             SET payment_status = 'Paid',
                 paid_at = NOW()
             WHERE id = ?
             AND payment_status = 'Unpaid'`,
            [req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Unpaid fine not found."
            });
        }

        res.json({
            message: "Fine payment recorded successfully."
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

module.exports = router;
