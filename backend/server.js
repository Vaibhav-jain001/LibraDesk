
require("dotenv").config();

const express = require("express");
const cors = require("cors");

const { testConnection } = require("./config/db");
const { verifyToken, staffOrAdmin } = require("./middleware/authMiddleware");

const studentRoutes = require("./routes/studentRoutes");
const bookRoutes = require("./routes/bookRoutes");
const publicBookRoutes = require("./routes/publicBookRoutes");
const transactionRoutes = require("./routes/transactionRoutes");
const fineRoutes = require("./routes/fineRoutes");
const authRoutes = require("./routes/authRoutes");
const memberRoutes = require("./routes/memberRoutes");
const reservationRoutes = require("./routes/reservationRoutes");

const app = express();

app.use(cors());
app.use(express.json());

// Public authentication
app.use("/api/auth", authRoutes);

// Public book catalogue
app.use("/api/public/books", publicBookRoutes);

// Staff and Admin only
app.use("/api/books", verifyToken, staffOrAdmin, bookRoutes);
app.use("/api/students", verifyToken, staffOrAdmin, studentRoutes);
app.use("/api/transactions", verifyToken, staffOrAdmin, transactionRoutes);
app.use("/api/fines", verifyToken, staffOrAdmin, fineRoutes);
app.use("/api/reservations", verifyToken, staffOrAdmin, reservationRoutes);

// Member routes
app.use("/api/member", verifyToken, memberRoutes);

// Home route
app.get("/", (req, res) => {
    res.send("Library Management System API is running");
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        await testConnection();

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();
