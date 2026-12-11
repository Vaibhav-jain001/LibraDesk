
import { useState, useEffect, useRef } from "react";
import html2canvas from "html2canvas";
import axios from "axios";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

import {
    BookOpen,
    Users,
    BookMarked,
    ArrowUpRight,
    MoreHorizontal,
    Plus,
    Download,
} from "lucide-react";

import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
} from "recharts";

import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import StatCard from "../components/StatCard";

const API = "http://localhost:5000/api";

const MONTHS = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
];

const CATEGORY_COLORS = [
    "#6366f1",
    "#0ea5e9",
    "#10b981",
    "#f59e0b",
    "#a78bfa",
    "#ec4899",
    "#14b8a6",
];

const getDateParts = (date) => {
    if (!date) return null;

    if (date instanceof Date) {
        return {
            year: date.getFullYear(),
            month: date.getMonth() + 1,
        };
    }

    const parts = String(date).slice(0, 10).split("-");

    if (parts.length !== 3) return null;

    const year = Number(parts[0]);
    const month = Number(parts[1]);

    if (!year || month < 1 || month > 12) return null;

    return { year, month };
};

const formatDate = (date) => {
    if (!date) return "-";

    const parts = getDateParts(date);

    if (!parts) return "-";

    const day = Number(String(date).slice(8, 10));

    return new Date(
        parts.year,
        parts.month - 1,
        day
    ).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

const getInitials = (name) => {
    return name
        ? name
            .split(" ")
            .map((word) => word[0])
            .join("")
            .substring(0, 2)
            .toUpperCase()
        : "NA";
};

function Dashboard({ onNavigate, currentUser, onLogout }) {
    const [books, setBooks] = useState([]);
    const [students, setStudents] = useState([]);
    const [transactions, setTransactions] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [showCategoryMenu, setShowCategoryMenu] = useState(false);

    const [selectedYear, setSelectedYear] = useState(
        new Date().getFullYear()
    );

    // References used to capture charts in PDF
    const monthlyChartRef = useRef(null);
    const categoryChartRef = useRef(null);

    // Capture a chart panel and add it to a separate PDF page
    const addChartToPDF = async (doc, element, heading) => {
        if (!element) {
            throw new Error(`${heading} chart could not be found.`);
        }

        const canvas = await html2canvas(element, {
            scale: 2,
            backgroundColor: "#ffffff",
            useCORS: true,
            logging: false,
        });

        const image = canvas.toDataURL("image/png");

        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();

        const margin = 15;
        const headingY = 20;
        const imageTop = 30;

        const maxWidth = pageWidth - margin * 2;
        const maxHeight = pageHeight - imageTop - margin;

        const ratio = Math.min(
            maxWidth / canvas.width,
            maxHeight / canvas.height
        );

        const imageWidth = canvas.width * ratio;
        const imageHeight = canvas.height * ratio;

        const x = (pageWidth - imageWidth) / 2;

        doc.addPage();

        doc.setFontSize(18);
        doc.text(heading, margin, headingY);

        doc.addImage(
            image,
            "PNG",
            x,
            imageTop,
            imageWidth,
            imageHeight
        );
    };

    // Fetch dashboard data
    useEffect(() => {
        const fetchDashboardData = async () => {
            const startTime = Date.now();

            try {
                const [booksRes, studentsRes, transactionsRes] =
                    await Promise.all([
                        axios.get(`${API}/books`),
                        axios.get(`${API}/students`),
                        axios.get(`${API}/transactions`),
                    ]);

                setBooks(booksRes.data);
                setStudents(studentsRes.data);
                setTransactions(transactionsRes.data);

            } catch (err) {
                console.error("Dashboard data error:", err);

                setError(
                    "Unable to load dashboard data. Please check your backend."
                );

            } finally {
                const elapsedTime = Date.now() - startTime;
                const remainingTime = Math.max(0, 500 - elapsedTime);

                await new Promise(resolve =>
                    setTimeout(resolve, remainingTime)
                );

                setLoading(false);
            }
        };

        fetchDashboardData();
    }, []);

    // Dashboard statistics
    const totalBooks = books.reduce(
        (sum, book) => sum + Number(book.quantity || 0),
        0
    );

    const availableBooks = books.reduce(
        (sum, book) => sum + Number(book.available || 0),
        0
    );

    const issuedBooks = transactions.filter(
        transaction => transaction.status === "Issued"
    ).length;

    const totalStudents = students.length;

    // Available transaction years
    const availableYears = [
        ...new Set([
            new Date().getFullYear(),
            ...transactions.flatMap(item => {
                const issueDate = getDateParts(item.issue_date);
                const returnDate = getDateParts(item.return_date);

                return [
                    issueDate?.year,
                    returnDate?.year,
                ].filter(Boolean);
            }),
        ]),
    ].sort((a, b) => b - a);

    // Monthly activity
    const monthlyData = MONTHS.map((month, index) => {
        const issued = transactions.filter(item => {
            const date = getDateParts(item.issue_date);

            return (
                date &&
                date.year === selectedYear &&
                date.month === index + 1
            );
        }).length;

        const returned = transactions.filter(item => {
            const date = getDateParts(item.return_date);

            return (
                item.status === "Returned" &&
                date &&
                date.year === selectedYear &&
                date.month === index + 1
            );
        }).length;

        return {
            month,
            issued,
            returned,
        };
    });

    // Category distribution
    const categoryCounts = books.reduce((result, book) => {
        const category = book.category?.trim() || "Uncategorized";

        result[category] =
            (result[category] || 0) + Number(book.quantity || 0);

        return result;
    }, {});

    const totalCategoryBooks = Object.values(categoryCounts).reduce(
        (sum, count) => sum + count,
        0
    );

    const categoryData = Object.entries(categoryCounts).map(
        ([name, count], index) => ({
            name,
            value: count,
            percentage: totalCategoryBooks
                ? Math.round((count / totalCategoryBooks) * 100)
                : 0,
            color: CATEGORY_COLORS[index % CATEGORY_COLORS.length],
        })
    );

    const recentTransactions = transactions.slice(0, 5);

    // Export complete dashboard report
    const handleExport = async () => {
        if (loading || error) return;

        try {
            const doc = new jsPDF();

            doc.setFontSize(20);
            doc.text("LibraDesk - Dashboard Report", 14, 20);

            doc.setFontSize(10);
            doc.text(
                `Generated On: ${new Date().toLocaleString("en-IN")}`,
                14,
                28
            );

            // Statistics
            autoTable(doc, {
                startY: 38,
                head: [["Dashboard Statistics", "Value"]],
                body: [
                    ["Total Books", totalBooks],
                    ["Available Books", availableBooks],
                    ["Books Issued", issuedBooks],
                    ["Total Students", totalStudents],
                ],
                theme: "grid",
                headStyles: {
                    fillColor: [79, 70, 229],
                },
            });

            // Category table
            autoTable(doc, {
                startY: doc.lastAutoTable.finalY + 12,
                head: [["Category", "Book Copies", "Percentage"]],
                body: categoryData.map(item => [
                    item.name,
                    item.value,
                    `${item.percentage}%`,
                ]),
                theme: "grid",
                headStyles: {
                    fillColor: [79, 70, 229],
                },
            });

            // Recent transactions table
            autoTable(doc, {
                startY: doc.lastAutoTable.finalY + 12,
                head: [[
                    "Student",
                    "Book",
                    "Issue Date",
                    "Due Date",
                    "Status",
                ]],
                body: recentTransactions.map(item => [
                    item.student_name,
                    item.book_title,
                    formatDate(item.issue_date),
                    formatDate(item.due_date),
                    item.status,
                ]),
                theme: "grid",
                headStyles: {
                    fillColor: [79, 70, 229],
                },
            });

            // Add monthly bar chart
            await addChartToPDF(
                doc,
                monthlyChartRef.current,
                "Monthly Book Activity"
            );

            // Add category pie chart and legend
            await addChartToPDF(
                doc,
                categoryChartRef.current,
                "Book Category Distribution"
            );

            doc.save("LibraDesk_Dashboard_Report.pdf");

        } catch (err) {
            console.error("PDF export error:", err);

            alert("Unable to generate PDF. Please try again.");
        }
    };

    // Export category report with pie chart
    const handleCategoryExport = async () => {
        if (loading || error || categoryData.length === 0) return;

        try {
            const doc = new jsPDF();

            doc.setFontSize(20);
            doc.text("LibraDesk - Book Category Report", 14, 20);

            doc.setFontSize(10);
            doc.text(
                `Generated On: ${new Date().toLocaleString("en-IN")}`,
                14,
                28
            );

            autoTable(doc, {
                startY: 38,
                head: [["Category", "Book Copies", "Percentage"]],
                body: categoryData.map(item => [
                    item.name,
                    item.value,
                    `${item.percentage}%`,
                ]),
                theme: "grid",
                headStyles: {
                    fillColor: [79, 70, 229],
                },
            });

            await addChartToPDF(
                doc,
                categoryChartRef.current,
                "Book Category Distribution"
            );

            doc.save("LibraDesk_Category_Report.pdf");

            setShowCategoryMenu(false);

        } catch (err) {
            console.error("Category PDF export error:", err);

            alert("Unable to generate category PDF. Please try again.");
        }
    };

    return (
        <div className="app-layout">
            <Sidebar
                onNavigate={onNavigate}
                activePage="dashboard"
                currentUser={currentUser}
                onLogout={onLogout}
            />

            <main className="main-content">
                <Navbar
                    onNavigate={onNavigate}
                    currentUser={currentUser}
                />

                <div className="dashboard-content">
                    <div className="page-heading">
                        <div>
                            <h1>Library Overview</h1>
                            <p>
                                Monitor your library performance and activities.
                            </p>
                        </div>

                        <div className="heading-actions">
                            <button
                                className="secondary-btn"
                                onClick={handleExport}
                                disabled={loading || !!error}
                            >
                                <Download size={17} />
                                Export PDF
                            </button>

                            <button
                                className="primary-btn"
                                onClick={() => onNavigate?.("books")}
                            >
                                <Plus size={18} />
                                Add New Book
                            </button>
                        </div>
                    </div>

                    {error && (
                        <p className="error-message">{error}</p>
                    )}

                    {/* Statistics Cards */}
                    <section className="stats-grid">
                        <StatCard
                            title="Total Books"
                            value={loading ? "..." : totalBooks}
                            change="Live"
                            subtitle="Total book copies"
                            icon={BookOpen}
                            color="blue"
                        />

                        <StatCard
                            title="Available Books"
                            value={loading ? "..." : availableBooks}
                            change="Live"
                            subtitle="Currently available"
                            icon={BookMarked}
                            color="green"
                        />

                        <StatCard
                            title="Books Issued"
                            value={loading ? "..." : issuedBooks}
                            change="Live"
                            subtitle="Currently issued"
                            icon={ArrowUpRight}
                            color="purple"
                        />

                        <StatCard
                            title="Total Students"
                            value={loading ? "..." : totalStudents}
                            change="Live"
                            subtitle="Registered students"
                            icon={Users}
                            color="orange"
                        />
                    </section>

                    {/* Charts */}
                    <section className="charts-grid">

                        {/* Monthly Book Activity */}
                        <div
                            className="panel monthly-panel"
                            ref={monthlyChartRef}
                        >
                            <div className="panel-header">
                                <div>
                                    <h3>Book Activity</h3>
                                    <p>
                                        Monthly issue and return overview
                                    </p>
                                </div>

                                <select
                                    value={selectedYear}
                                    onChange={e =>
                                        setSelectedYear(Number(e.target.value))
                                    }
                                >
                                    {availableYears.map(year => (
                                        <option key={year} value={year}>
                                            {year}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="chart-legend">
                                <span>
                                    <i className="legend-dot issued-dot"></i>
                                    Books Issued
                                </span>

                                <span>
                                    <i className="legend-dot returned-dot"></i>
                                    Books Returned
                                </span>
                            </div>

                            <div className="bar-chart">
                                {loading ? (
                                    <div className="chart-loading">
                                        <div className="chart-spinner"></div>
                                        Loading book activity...
                                    </div>
                                ) : (
                                    <ResponsiveContainer
                                        width="100%"
                                        height="100%"
                                    >
                                        <BarChart
                                            data={monthlyData}
                                            barGap={5}
                                        >
                                            <CartesianGrid
                                                strokeDasharray="3 3"
                                                vertical={false}
                                                stroke="#edf0f5"
                                            />

                                            <XAxis dataKey="month" />
                                            <YAxis allowDecimals={false} />
                                            <Tooltip />

                                            <Bar
                                                dataKey="issued"
                                                fill="#6366f1"
                                                radius={[5, 5, 0, 0]}
                                                name="Books Issued"
                                            />

                                            <Bar
                                                dataKey="returned"
                                                fill="#a5b4fc"
                                                radius={[5, 5, 0, 0]}
                                                name="Books Returned"
                                            />
                                        </BarChart>
                                    </ResponsiveContainer>
                                )}
                            </div>
                        </div>

                        {/* Book Categories */}
                        <div
                            className="panel category-panel"
                            ref={categoryChartRef}
                        >
                            <div className="panel-header">
                                <div>
                                    <h3>Book Categories</h3>
                                    <p>Distribution by category</p>
                                </div>

                                <div className="category-menu-container">
                                    <button
                                        className="icon-btn"
                                        aria-label="More options"
                                        onClick={() =>
                                            setShowCategoryMenu(
                                                !showCategoryMenu
                                            )
                                        }
                                    >
                                        <MoreHorizontal size={21} />
                                    </button>

                                    {showCategoryMenu && (
                                        <div className="category-dropdown">
                                            <button
                                                onClick={() => {
                                                    setShowCategoryMenu(false);
                                                    onNavigate?.("books");
                                                }}
                                            >
                                                View All Books
                                            </button>

                                            <button
                                                onClick={handleCategoryExport}
                                                disabled={
                                                    loading ||
                                                    !!error ||
                                                    categoryData.length === 0
                                                }
                                            >
                                                Export Category Report PDF
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {loading ? (
                                <div className="pie-chart">
                                    Loading categories...
                                </div>
                            ) : categoryData.length === 0 ? (
                                <div className="pie-chart">
                                    No book categories available.
                                </div>
                            ) : (
                                <>
                                    <div className="pie-chart">
                                        <ResponsiveContainer
                                            width="100%"
                                            height="100%"
                                        >
                                            <PieChart>
                                                <Pie
                                                    data={categoryData}
                                                    dataKey="value"
                                                    nameKey="name"
                                                    innerRadius={65}
                                                    outerRadius={95}
                                                    paddingAngle={3}
                                                >
                                                    {categoryData.map(item => (
                                                        <Cell
                                                            key={item.name}
                                                            fill={item.color}
                                                        />
                                                    ))}
                                                </Pie>

                                                <Tooltip
                                                    formatter={(
                                                        value,
                                                        name,
                                                        props
                                                    ) => [
                                                            `${value} copies (${props.payload.percentage}%)`,
                                                            name,
                                                        ]}
                                                />
                                            </PieChart>
                                        </ResponsiveContainer>
                                    </div>

                                    <div className="category-legend">
                                        {categoryData.map(item => (
                                            <div
                                                className="category-item"
                                                key={item.name}
                                            >
                                                <span>
                                                    <i
                                                        style={{
                                                            background: item.color,
                                                        }}
                                                    ></i>
                                                    {item.name}
                                                </span>

                                                <strong>
                                                    {item.percentage}%
                                                </strong>
                                            </div>
                                        ))}
                                    </div>
                                </>
                            )}
                        </div>
                    </section>

                    {/* Recent Transactions */}
                    <section className="panel transactions-panel">
                        <div className="panel-header">
                            <div>
                                <h3>Recent Transactions</h3>
                                <p>
                                    Latest book issue and return activities
                                </p>
                            </div>

                            <button
                                className="view-all-btn"
                                onClick={() => onNavigate?.("transactions")}
                            >
                                View All
                            </button>
                        </div>

                        <div className="table-wrapper">
                            <table>
                                <thead>
                                    <tr>
                                        <th>STUDENT</th>
                                        <th>BOOK TITLE</th>
                                        <th>ISSUE DATE</th>
                                        <th>DUE DATE</th>
                                        <th>STATUS</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {loading ? (
                                        <tr>
                                            <td colSpan="5">
                                                Loading transactions...
                                            </td>
                                        </tr>
                                    ) : recentTransactions.length === 0 ? (
                                        <tr>
                                            <td colSpan="5">
                                                No transactions found.
                                            </td>
                                        </tr>
                                    ) : (
                                        recentTransactions.map(item => {
                                            const dueDate = getDateParts(
                                                item.due_date
                                            );

                                            const today = new Date();

                                            const isOverdue =
                                                item.status === "Issued" &&
                                                dueDate &&
                                                (
                                                    dueDate.year < today.getFullYear() ||
                                                    (
                                                        dueDate.year === today.getFullYear() &&
                                                        dueDate.month < today.getMonth() + 1
                                                    ) ||
                                                    (
                                                        dueDate.year === today.getFullYear() &&
                                                        dueDate.month === today.getMonth() + 1 &&
                                                        Number(
                                                            String(item.due_date).slice(8, 10)
                                                        ) < today.getDate()
                                                    )
                                                );

                                            const displayStatus = isOverdue
                                                ? "Overdue"
                                                : item.status;

                                            return (
                                                <tr key={item.id}>
                                                    <td>
                                                        <div className="student-cell">
                                                            <div className="student-avatar">
                                                                {getInitials(
                                                                    item.student_name
                                                                )}
                                                            </div>

                                                            <strong>
                                                                {item.student_name}
                                                            </strong>
                                                        </div>
                                                    </td>

                                                    <td>{item.book_title}</td>

                                                    <td>
                                                        {formatDate(item.issue_date)}
                                                    </td>

                                                    <td>
                                                        {formatDate(item.due_date)}
                                                    </td>

                                                    <td>
                                                        <span
                                                            className={`status-badge ${displayStatus.toLowerCase()}`}
                                                        >
                                                            {displayStatus}
                                                        </span>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </section>

                    <footer className="dashboard-footer">
                        <span>
                            © 2026 LibraDesk. All rights reserved.
                        </span>

                        <span>Library Management System</span>
                    </footer>
                </div>
            </main>
        </div>
    );
}

export default Dashboard;
