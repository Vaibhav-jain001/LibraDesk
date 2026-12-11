
import { useEffect, useState } from "react";
import axios from "axios";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import Swal from "sweetalert2";

import {
    BookOpen,
    Users,
    BookCheck,
    Clock,
    ArrowUpRight,
    ArrowDownLeft,
    Download,
    IndianRupee,
    Wallet,
    CircleDollarSign
} from "lucide-react";

import {
    BarChart,
    Bar,
    PieChart,
    Pie,
    Cell,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer
} from "recharts";

const API = "http://localhost:5000/api";

function Reports({ onNavigate }) {
    const [books, setBooks] = useState([]);
    const [students, setStudents] = useState([]);
    const [transactions, setTransactions] = useState([]);
    const [fines, setFines] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Fetch report data
    useEffect(() => {
        const fetchReports = async () => {
            try {
                const [
                    bookRes,
                    studentRes,
                    transactionRes,
                    fineRes
                ] = await Promise.all([
                    axios.get(`${API}/books`),
                    axios.get(`${API}/students`),
                    axios.get(`${API}/transactions`),
                    axios.get(`${API}/fines`)
                ]);

                setBooks(bookRes.data);
                setStudents(studentRes.data);
                setTransactions(transactionRes.data);
                setFines(fineRes.data);

            } catch (err) {
                console.error("Error fetching reports:", err);

                setError(
                    "Unable to load reports. Please check your backend."
                );

            } finally {
                setLoading(false);
            }
        };

        fetchReports();
    }, []);

    // Parse MySQL dates without timezone conversion
    const getDateParts = (value) => {
        if (!value) return null;

        if (value instanceof Date) {
            return {
                year: value.getFullYear(),
                month: value.getMonth(),
                day: value.getDate()
            };
        }

        const dateString = String(value).slice(0, 10);
        const [year, month, day] = dateString.split("-").map(Number);

        if (!year || !month || !day) return null;

        return {
            year,
            month: month - 1,
            day
        };
    };

    const today = new Date();

    const todayParts = {
        year: today.getFullYear(),
        month: today.getMonth(),
        day: today.getDate()
    };

    // Overdue books
    const overdueCount = transactions.filter((t) => {
        const dueDate = getDateParts(t.due_date);

        if (!dueDate || t.status !== "Issued") return false;

        return (
            dueDate.year < todayParts.year ||
            (
                dueDate.year === todayParts.year &&
                dueDate.month < todayParts.month
            ) ||
            (
                dueDate.year === todayParts.year &&
                dueDate.month === todayParts.month &&
                dueDate.day < todayParts.day
            )
        );
    }).length;

    // Transaction statistics
    const totalIssued = transactions.filter(
        (t) => t.status === "Issued"
    ).length;

    const totalReturned = transactions.filter(
        (t) => t.status === "Returned"
    ).length;

    // Book statistics
    const totalCopies = books.reduce(
        (sum, book) => sum + Number(book.quantity || 0),
        0
    );

    const availableCopies = books.reduce(
        (sum, book) => sum + Number(book.available || 0),
        0
    );

    // Fine statistics
    const totalFines = fines.reduce(
        (sum, fine) => sum + Number(fine.fine_amount || 0),
        0
    );

    const collectedFines = fines
        .filter((fine) => fine.payment_status === "Paid")
        .reduce(
            (sum, fine) => sum + Number(fine.fine_amount || 0),
            0
        );

    const pendingFines = fines
        .filter((fine) => fine.payment_status === "Unpaid")
        .reduce(
            (sum, fine) => sum + Number(fine.fine_amount || 0),
            0
        );

    // Category-wise book distribution
    const COLORS = [
        "#6366f1",
        "#10b981",
        "#f59e0b",
        "#ef4444",
        "#8b5cf6",
        "#06b6d4",
        "#ec4899",
        "#64748b"
    ];

    const categoryCounts = books.reduce((result, book) => {
        const category = book.category || "Other";

        result[category] =
            (result[category] || 0) + Number(book.quantity || 0);

        return result;
    }, {});

    const categoryData = Object.entries(categoryCounts).map(
        ([name, value], index) => ({
            name,
            value,
            percentage: totalCopies
                ? ((value / totalCopies) * 100).toFixed(1)
                : 0,
            color: COLORS[index % COLORS.length]
        })
    );

    // Monthly book activity for the last 6 months
    const monthlyData = Array.from({ length: 6 }, (_, index) => {
        const date = new Date();
        date.setDate(1);
        date.setMonth(date.getMonth() - (5 - index));

        const month = date.getMonth();
        const year = date.getFullYear();

        const issued = transactions.filter((t) => {
            const issueDate = getDateParts(t.issue_date);

            return (
                issueDate &&
                issueDate.month === month &&
                issueDate.year === year
            );
        }).length;

        const returned = transactions.filter((t) => {
            const returnDate = getDateParts(t.return_date);

            return (
                returnDate &&
                returnDate.month === month &&
                returnDate.year === year
            );
        }).length;

        return {
            month: date.toLocaleString("en-US", {
                month: "short"
            }),
            Issued: issued,
            Returned: returned
        };
    });

    // Report statistics
    const reports = [
        {
            title: "Total Books",
            value: totalCopies,
            icon: BookOpen,
            color: "blue"
        },
        {
            title: "Available Copies",
            value: availableCopies,
            icon: BookCheck,
            color: "green"
        },
        {
            title: "Registered Students",
            value: students.length,
            icon: Users,
            color: "purple"
        },
        {
            title: "Currently Issued",
            value: totalIssued,
            icon: ArrowUpRight,
            color: "orange"
        },
        {
            title: "Returned Books",
            value: totalReturned,
            icon: ArrowDownLeft,
            color: "green"
        },
        {
            title: "Overdue Books",
            value: overdueCount,
            icon: Clock,
            color: "red"
        },
        {
            title: "Total Fines",
            value: `INR ${totalFines.toFixed(2)}`,
            icon: IndianRupee,
            color: "blue"
        },
        {
            title: "Collected Fines",
            value: `INR ${collectedFines.toFixed(2)}`,
            icon: Wallet,
            color: "green"
        },
        {
            title: "Pending Fines",
            value: `INR ${pendingFines.toFixed(2)}`,
            icon: CircleDollarSign,
            color: "orange"
        }
    ];

    // Export report as PDF
    const handleExportPDF = () => {
        if (loading || error) {
            Swal.fire({
                title: "Report Not Ready",
                text: "Please wait until report data is loaded.",
                icon: "warning",
                confirmButtonColor: "#4f46e5"
            });

            return;
        }

        const doc = new jsPDF();

        doc.setFontSize(20);
        doc.text("Library Management System", 14, 20);

        doc.setFontSize(14);
        doc.text("Reports & Analytics", 14, 30);

        doc.setFontSize(10);
        doc.text(
            `Generated on: ${new Date().toLocaleDateString()}`,
            14,
            38
        );

        // Statistics table
        autoTable(doc, {
            startY: 48,
            head: [["Report", "Value"]],
            body: reports.map((report) => [
                report.title,
                report.value
            ]),
            theme: "grid",
            headStyles: {
                fillColor: [79, 70, 229]
            }
        });

        // Monthly activity table
        autoTable(doc, {
            startY: doc.lastAutoTable.finalY + 15,
            head: [["Month", "Books Issued", "Books Returned"]],
            body: monthlyData.map((item) => [
                item.month,
                item.Issued,
                item.Returned
            ]),
            theme: "grid",
            headStyles: {
                fillColor: [79, 70, 229]
            }
        });

        // Category distribution table
        autoTable(doc, {
            startY: doc.lastAutoTable.finalY + 15,
            head: [["Category", "Total Copies", "Percentage"]],
            body: categoryData.map((item) => [
                item.name,
                item.value,
                `${item.percentage}%`
            ]),
            theme: "grid",
            headStyles: {
                fillColor: [79, 70, 229]
            }
        });

        // Fine details table
        autoTable(doc, {
            startY: doc.lastAutoTable.finalY + 15,
            head: [[
                "Student",
                "Book",
                "Overdue Days",
                "Fine Amount",
                "Payment Status"
            ]],
            body: fines.map((fine) => [
                fine.student_name,
                fine.book_title,
                fine.overdue_days,
                `Rs. ${Number(fine.fine_amount).toFixed(2)}`,
                fine.payment_status
            ]),
            theme: "grid",
            headStyles: {
                fillColor: [79, 70, 229]
            }
        });

        doc.save("Library-Management-Report.pdf");

        Swal.fire({
            title: "Report Exported!",
            text: "Your PDF report has been downloaded.",
            icon: "success",
            confirmButtonColor: "#4f46e5"
        });
    };

    return (
        <div className="app-layout">
            <Sidebar
                onNavigate={onNavigate}
                activePage="reports"
            />

            <main className="main-content">
                <Navbar onNavigate={onNavigate} />

                <div className="reports-content">

                    {/* Page Heading */}
                    <div className="page-heading">
                        <div>
                            <h1>Reports & Analytics</h1>
                            <p>Overview of your library activities.</p>
                        </div>

                        <button
                            className="export-btn"
                            onClick={handleExportPDF}
                            disabled={loading || !!error}
                        >
                            <Download size={18} />
                            Export PDF
                        </button>
                    </div>

                    {/* Error Message */}
                    {error && (
                        <p className="books-message">
                            {error}
                        </p>
                    )}

                    {/* Statistics Cards */}
                    <div className="reports-grid">
                        {reports.map((report) => {
                            const Icon = report.icon;

                            return (
                                <div
                                    className="stat-card"
                                    key={report.title}
                                >
                                    <div className="stat-top">
                                        <p className="stat-title">
                                            {report.title}
                                        </p>

                                        <div className={`stat-icon ${report.color}`}>
                                            <Icon size={22} />
                                        </div>
                                    </div>

                                    <h2>
                                        {loading ? "..." : report.value}
                                    </h2>
                                </div>
                            );
                        })}
                    </div>

                    {/* Monthly Activity Chart */}
                    <div className="panel reports-chart">
                        <div className="panel-header">
                            <div>
                                <h3>Monthly Book Activity</h3>
                                <p>
                                    Books issued and returned over the last 6 months
                                </p>
                            </div>
                        </div>

                        <div className="bar-chart">
                            {loading ? (
                                <div className="chart-loading">
                                    <div className="chart-spinner"></div>
                                    Loading report data...
                                </div>
                            ) : error ? (
                                <div className="chart-loading">
                                    Unable to load chart data.
                                </div>
                            ) : transactions.length === 0 ? (
                                <div className="chart-loading">
                                    No transaction data available.
                                </div>
                            ) : (
                                <ResponsiveContainer
                                    width="100%"
                                    height="100%"
                                >
                                    <BarChart data={monthlyData}>
                                        <CartesianGrid
                                            strokeDasharray="3 3"
                                            vertical={false}
                                        />

                                        <XAxis dataKey="month" />

                                        <YAxis allowDecimals={false} />

                                        <Tooltip />

                                        <Legend />

                                        <Bar
                                            dataKey="Issued"
                                            fill="#6366f1"
                                            radius={[5, 5, 0, 0]}
                                        />

                                        <Bar
                                            dataKey="Returned"
                                            fill="#10b981"
                                            radius={[5, 5, 0, 0]}
                                        />
                                    </BarChart>
                                </ResponsiveContainer>
                            )}
                        </div>
                    </div>

                    {/* Category-wise Book Distribution */}
                    <div className="panel reports-chart">
                        <div className="panel-header">
                            <div>
                                <h3>Category-wise Book Distribution</h3>
                                <p>
                                    Distribution of total book copies by category
                                </p>
                            </div>
                        </div>

                        <div className="pie-chart">
                            {loading ? (
                                <div className="chart-loading">
                                    <div className="chart-spinner"></div>
                                    Loading category data...
                                </div>
                            ) : error ? (
                                <div className="chart-loading">
                                    Unable to load category data.
                                </div>
                            ) : categoryData.length === 0 ? (
                                <div className="chart-loading">
                                    No book data available.
                                </div>
                            ) : (
                                <ResponsiveContainer
                                    width="100%"
                                    height="100%"
                                >
                                    <PieChart>
                                        <Pie
                                            data={categoryData}
                                            dataKey="value"
                                            nameKey="name"
                                            cx="50%"
                                            cy="50%"
                                            outerRadius={85}
                                            label={({ name, percentage }) =>
                                                `${name} (${percentage}%)`
                                            }
                                        >
                                            {categoryData.map((entry, index) => (
                                                <Cell
                                                    key={`cell-${index}`}
                                                    fill={entry.color}
                                                />
                                            ))}
                                        </Pie>

                                        <Tooltip
                                            formatter={(value, name) => [
                                                `${value} copies`,
                                                name
                                            ]}
                                        />

                                        <Legend />
                                    </PieChart>
                                </ResponsiveContainer>
                            )}
                        </div>
                    </div>

                </div>
            </main>
        </div>
    );
}

export default Reports;
