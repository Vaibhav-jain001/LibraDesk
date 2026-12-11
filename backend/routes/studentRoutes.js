const express = require("express");
const router = express.Router();
const { db } = require("../config/db");

// Get all students
router.get("/", async (req, res) => {
    try {
        const [students] = await db.query("SELECT * FROM students");
        res.json(students);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});


// Add a student
router.post("/", async (req, res) => {
    try {
        const { name, email, phone, department } = req.body;

        const [result] = await db.query(
            `INSERT INTO students (name, email, phone, department)
             VALUES (?, ?, ?, ?)`,
            [name, email, phone, department]
        );

        res.status(201).json({
            message: "Student added successfully",
            studentId: result.insertId
        });

    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "This email is already registered."
            });
        }

        res.status(500).json({
            message: "Unable to add student.",
            error: error.message
        });
    }
});



// Delete a student
router.delete("/:id", async (req, res) => {
    try {
        const studentId = req.params.id;

        // Check for active issued books
        const [transactions] = await db.query(
            `SELECT id FROM transactions
             WHERE student_id = ? AND status = 'Issued'`,
            [studentId]
        );

        if (transactions.length > 0) {
            return res.status(409).json({
                message: "Cannot delete this student because they have books that are currently issued."
            });
        }

        // Delete student
        const [result] = await db.query(
            "DELETE FROM students WHERE id = ?",
            [studentId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Student not found."
            });
        }

        res.json({
            message: "Student deleted successfully."
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});



// Update student
router.put("/:id", async (req, res) => {
    try {
        const { name, email, phone, department } = req.body;

        const [result] = await db.query(
            `UPDATE students
             SET name = ?, email = ?, phone = ?, department = ?
             WHERE id = ?`,
            [name, email, phone, department, req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Student not found."
            });
        }

        res.json({
            message: "Student updated successfully."
        });

    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "This email is already registered."
            });
        }

        res.status(500).json({
            message: "Unable to update student.",
            error: error.message
        });
    }
});


module.exports = router;