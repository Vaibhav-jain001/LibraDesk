function StatCard({ title, value, change, icon: Icon, color, subtitle }) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <div>
          <p className="stat-title">{title}</p>
          <h2>{value}</h2>
        </div>

        <div className={`stat-icon ${color}`}>
          <Icon size={23} />
        </div>
      </div>

      <div className="stat-bottom">
        <span className="stat-change">{change}</span>
        <span className="stat-subtitle">{subtitle}</span>
      </div>
    </div>
  );
}

export default StatCard;