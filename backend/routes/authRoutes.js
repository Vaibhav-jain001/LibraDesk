
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { db } = require("../config/db");
const { verifyToken, adminOnly } = require("../middleware/authMiddleware");

const router = express.Router();

// Public Member Registration
router.post("/signup", async (req, res) => {
    try {
        const { name, email, password } = req.body;

        // Validate required fields
        if (!name?.trim() || !email?.trim() || !password) {
            return res.status(400).json({
                message: "Name, email and password are required."
            });
        }

        // Validate name
        if (name.trim().length < 2) {
            return res.status(400).json({
                message: "Name must contain at least 2 characters."
            });
        }

        // Validate email format
        const normalizedEmail = email.trim().toLowerCase();
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(normalizedEmail)) {
            return res.status(400).json({
                message: "Please enter a valid email address."
            });
        }

        // Validate password
        if (password.length < 6) {
            return res.status(400).json({
                message: "Password must contain at least 6 characters."
            });
        }

        // Check whether email already exists
        const [existingUsers] = await db.query(
            "SELECT id FROM users WHERE email = ?",
            [normalizedEmail]
        );

        if (existingUsers.length > 0) {
            return res.status(409).json({
                message: "Email is already registered."
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create member account and student record together
        const connection = await db.getConnection();

        try {
            await connection.beginTransaction();

            // Insert into users table
            const [result] = await connection.query(
                `INSERT INTO users (name, email, password, role)
                 VALUES (?, ?, ?, 'member')`,
                [name.trim(), normalizedEmail, hashedPassword]
            );

            // Insert into students table
            await connection.query(
                `INSERT INTO students (name, email)
                 VALUES (?, ?)`,
                [name.trim(), normalizedEmail]
            );

            await connection.commit();

            res.status(201).json({
                message: "Member registration successful.",
                member: {
                    id: result.insertId,
                    name: name.trim(),
                    email: normalizedEmail,
                    role: "member"
                }
            });

        } catch (error) {
            await connection.rollback();
            throw error;

        } finally {
            connection.release();
        }

    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "Email is already registered."
            });
        }

        console.error("Signup error:", error);

        res.status(500).json({
            message: "Unable to register member."
        });
    }
});


// User Login - Admin, Staff and Member
router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required."
            });
        }

        const [users] = await db.query(
            "SELECT * FROM users WHERE email = ?",
            [email.trim().toLowerCase()]
        );

        if (users.length === 0) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        const user = users[0];

        const isPasswordValid = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        const token = jwt.sign(
            {
                id: user.id,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1d"
            }
        );

        res.json({
            message: "Login successful.",
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to login."
        });
    }
});


// Get All Staff - Admin Only
router.get("/staff", verifyToken, adminOnly, async (req, res) => {
    try {
        const [staff] = await db.query(
            `SELECT id, name, email, role, created_at
             FROM users
             WHERE role = 'staff'
             ORDER BY id DESC`
        );

        res.json(staff);

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});


// Create Staff Account - Admin Only
router.post("/staff", verifyToken, adminOnly, async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name?.trim() || !email?.trim() || !password) {
            return res.status(400).json({
                message: "All fields are required."
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                message: "Password must contain at least 6 characters."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const [existingUsers] = await db.query(
            "SELECT id FROM users WHERE email = ?",
            [normalizedEmail]
        );

        if (existingUsers.length > 0) {
            return res.status(409).json({
                message: "Email is already registered."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        await db.query(
            `INSERT INTO users (name, email, password, role)
             VALUES (?, ?, ?, 'staff')`,
            [name.trim(), normalizedEmail, hashedPassword]
        );

        res.status(201).json({
            message: "Staff account created successfully."
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});


// Delete Staff Account - Admin Only
router.delete("/staff/:id", verifyToken, adminOnly, async (req, res) => {
    try {
        const staffId = req.params.id;

        const [result] = await db.query(
            "DELETE FROM users WHERE id = ? AND role = 'staff'",
            [staffId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Staff account not found."
            });
        }

        res.json({
            message: "Staff account deleted successfully."
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

module.exports = router;
