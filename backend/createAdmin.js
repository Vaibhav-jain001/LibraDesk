
require("dotenv").config();

const bcrypt = require("bcryptjs");
const { db } = require("./config/db");

const createAdmin = async () => {
    try {
        const [admins] = await db.query(
            "SELECT id FROM users WHERE role = 'admin'"
        );

        if (admins.length > 0) {
            console.log("An Admin account already exists.");
            return;
        }

        const name = process.env.ADMIN_NAME;
        const email = process.env.ADMIN_EMAIL;
        const password = process.env.ADMIN_PASSWORD;

        if (!name || !email || !password) {
            throw new Error("Admin details are missing from .env");
        }

        if (password.length < 8) {
            throw new Error("Admin password must have at least 8 characters.");
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        await db.query(
            `INSERT INTO users (name, email, password, role)
             VALUES (?, ?, ?, 'admin')`,
            [name.trim(), email.trim().toLowerCase(), hashedPassword]
        );

        console.log("Admin account created successfully.");

    } catch (error) {
        console.error("Admin creation failed:", error.message);

    } finally {
        await db.end();
    }
};

createAdmin();
