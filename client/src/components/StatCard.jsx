function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  trendType = "positive",
}) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <div className="stat-icon">
          <Icon size={21} />
        </div>

        {trend && (
          <span className={`trend ${trendType}`}>
            {trend}
          </span>
        )}
      </div>

      <div className="stat-content">
        <span>{title}</span>
        <h3>{value}</h3>
        <p>{subtitle}</p>
      </div>
    </div>
  );
}

export default StatCard;