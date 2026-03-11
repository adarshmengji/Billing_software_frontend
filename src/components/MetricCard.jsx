import './MetricCard.css';

const MetricCard = ({ title, value, icon, type = 'primary' }) => {
    return (
        <div className="metric-card card">
            <div className="metric-content">
                <h3 className="metric-title">{title}</h3>
                <p className={`metric-value text-${type}`}>{value}</p>
            </div>
            <div className={`metric-icon-bg bg-${type}`}>
                {icon}
            </div>
        </div>
    );
};

export default MetricCard;
