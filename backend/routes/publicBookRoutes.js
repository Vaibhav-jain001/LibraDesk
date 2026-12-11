
const express = require("express");
const router = express.Router();
const { db } = require("../config/db");

// Public book catalogue - no login required
router.get("/", async (req, res) => {
    try {
        const search = req.query.search?.trim() || "";

        const sql = `
            SELECT id, title, author, isbn, category,
                   quantity, available, shelf
            FROM books
            WHERE title LIKE ?
               OR author LIKE ?
               OR category LIKE ?
               OR isbn LIKE ?
            ORDER BY title ASC
        `;

        const searchValue = `%${search}%`;

        const [books] = await db.query(sql, [
            searchValue,
            searchValue,
            searchValue,
            searchValue
        ]);

        res.json(books);

    } catch (error) {
        console.error("Public book catalogue error:", error.message);

        res.status(500).json({
            message: "Unable to load books."
        });
    }
});

module.exports = router;
