
const jwt = require("jsonwebtoken");

// Verify login token
const verifyToken = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            message: "Access denied. Please login first."
        });
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
        next();

    } catch (error) {
        return res.status(401).json({
            message: "Invalid or expired token."
        });
    }
};

// Only Admin
const adminOnly = (req, res, next) => {
    if (!req.user || req.user.role !== "admin") {
        return res.status(403).json({
            message: "Access denied. Admin permission required."
        });
    }

    next();
};

// Admin and Staff
const staffOrAdmin = (req, res, next) => {
    if (!req.user || !["admin", "staff"].includes(req.user.role)) {
        return res.status(403).json({
            message: "Access denied. Staff or Admin permission required."
        });
    }

    next();
};

module.exports = {
    verifyToken,
    adminOnly,
    staffOrAdmin
};
