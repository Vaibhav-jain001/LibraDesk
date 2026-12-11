
import {
    LayoutDashboard,
    BookOpen,
    Users,
    ArrowLeftRight,
    Clock,
    ChartNoAxesCombined,
    Settings,
    HelpCircle,
    Library,
    IndianRupee,
    LogOut,
    Bookmark
} from "lucide-react";

function Sidebar({
    onNavigate,
    activePage,
    currentUser,
    onLogout
}) {
    const menuItems = [
        { name: "Dashboard", page: "dashboard", icon: LayoutDashboard },
        { name: "Books", page: "books", icon: BookOpen },
        { name: "Students", page: "students", icon: Users },
        { name: "Issue & Return", page: "transactions", icon: ArrowLeftRight },
        { name: "Reservations", page: "reservations", icon: Bookmark },
        { name: "Overdue Books", page: "overdue", icon: Clock },
        { name: "Fine Management", page: "fines", icon: IndianRupee },
        { name: "Reports", page: "reports", icon: ChartNoAxesCombined },
    ];

    return (
        <aside className="sidebar">

            {/* Sidebar Logo */}
            <div className="sidebar-logo">
                <div className="logo-icon">
                    <Library size={24} />
                </div>

                <div>
                    <h2>LibraDesk</h2>
                    <span>Library Management</span>
                </div>
            </div>

            {/* Main Navigation */}
            <div className="sidebar-section">
                <p className="sidebar-label">MAIN MENU</p>

                <nav>
                    {menuItems.map((item) => {
                        const Icon = item.icon;

                        return (
                            <button
                                type="button"
                                key={item.name}
                                className={`sidebar-link ${
                                    activePage === item.page ? "active" : ""
                                }`}
                                onClick={() => onNavigate(item.page)}
                            >
                                <Icon size={19} />
                                <span>{item.name}</span>
                            </button>
                        );
                    })}
                </nav>
            </div>

            {/* Sidebar Bottom */}
            <div className="sidebar-bottom">

                <button type="button" className="sidebar-link">
                    <Settings size={19} />
                    <span>Settings</span>
                </button>

                <button type="button" className="sidebar-link">
                    <HelpCircle size={19} />
                    <span>Help & Support</span>
                </button>

                {/* Clickable User Profile */}
                <button
                    type="button"
                    className="sidebar-profile"
                    onClick={() => {
                        if (currentUser?.role === "admin") {
                            onNavigate("admin");
                        }
                    }}
                    title={
                        currentUser?.role === "admin"
                            ? "Open Admin Panel"
                            : "User Profile"
                    }
                >
                    <div className="profile-avatar">
                        {currentUser?.name?.charAt(0).toUpperCase() || "U"}
                    </div>

                    <div>
                        <h4>{currentUser?.name || "User"}</h4>

                        <span>
                            {currentUser?.role === "admin"
                                ? "Administrator"
                                : "Staff"}
                        </span>
                    </div>
                </button>

                {/* Logout */}
                {onLogout && (
                    <button
                        type="button"
                        className="sidebar-link sidebar-logout"
                        onClick={onLogout}
                    >
                        <LogOut size={19} />
                        <span>Logout</span>
                    </button>
                )}

            </div>
        </aside>
    );
}

export default Sidebar;
