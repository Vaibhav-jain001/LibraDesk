const express = require("express");
const router = express.Router();
const { db } = require("../config/db");

// Get all reservations (Staff/Admin)
router.get("/", async (req, res) => {
    try {
        const [reservations] = await db.query(
            `SELECT
                r.id,
                s.name AS member_name,
                s.email AS member_email,
                b.title AS book_title,
                b.author,
                r.reservation_date,
                r.status
             FROM reservations r
             JOIN students s ON r.student_id = s.id
             JOIN books b ON r.book_id = b.id
             ORDER BY r.id DESC`
        );

        res.json(reservations);

    } catch (error) {
        console.error("Get reservations error:", error);

        res.status(500).json({
            message: "Unable to fetch reservations."
        });
    }
});

// Approve or cancel a reservation
router.patch("/:id/status", async (req, res) => {
    try {
        const { status } = req.body;
        const reservationId = req.params.id;

        if (!["Approved", "Cancelled"].includes(status)) {
            return res.status(400).json({
                message: "Invalid reservation status."
            });
        }

        const [reservations] = await db.query(
            `SELECT r.id, r.book_id, r.status, b.available
             FROM reservations r
             JOIN books b ON r.book_id = b.id
             WHERE r.id = ?`,
            [reservationId]
        );

        if (reservations.length === 0) {
            return res.status(404).json({
                message: "Reservation not found."
            });
        }

        const reservation = reservations[0];

        if (reservation.status !== "Pending") {
            return res.status(400).json({
                message: "Only pending reservations can be updated."
            });
        }

        if (status === "Approved" && reservation.available <= 0) {
            return res.status(400).json({
                message: "Book is still unavailable."
            });
        }

        await db.query(
            "UPDATE reservations SET status = ? WHERE id = ?",
            [status, reservationId]
        );

        res.json({
            message: `Reservation ${status.toLowerCase()} successfully.`
        });

    } catch (error) {
        console.error("Update reservation error:", error);

        res.status(500).json({
            message: "Unable to update reservation."
        });
    }
});

module.exports = router;