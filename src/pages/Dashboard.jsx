import { useState, useEffect } from 'react';
import { IndianRupee, FileText, AlertTriangle } from 'lucide-react';
import { dashboardService } from '../services/api';
import MetricCard from '../components/MetricCard';
import './Dashboard.css';

const Dashboard = () => {
    const [salesData, setSalesData] = useState({ totalSalesToday: 0, totalInvoicesToday: 0 });
    const [topProducts, setTopProducts] = useState([]);
    const [lowStock, setLowStock] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                const [salesRes, productsRes, stockRes] = await Promise.all([
                    dashboardService.getSalesToday(),
                    dashboardService.getTopProducts(),
                    dashboardService.getLowStock()
                ]);

                setSalesData(salesRes.data || { totalSalesToday: 0, totalInvoicesToday: 0 });
                setTopProducts(productsRes.data);
                setLowStock(stockRes.data);
            } catch (error) {
                console.error("Error fetching dashboard data:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchDashboardData();
    }, []);

    if (loading) return <div className="loading">Loading dashboard...</div>;

    return (
        <div className="dashboard-page">
            <h1>Dashboard Overview</h1>

            <div className="metrics-grid">
                <MetricCard
                    title="Today's Sales"
                    value={`₹${salesData.totalSalesToday.toFixed(2)}`}
                    icon={<IndianRupee size={24} />}
                    type="success"
                />
                <MetricCard
                    title="Invoices Today"
                    value={salesData.totalInvoicesToday}
                    icon={<FileText size={24} />}
                    type="primary"
                />
                <MetricCard
                    title="Low Stock Items"
                    value={lowStock.length}
                    icon={<AlertTriangle size={24} />}
                    type={lowStock.length > 0 ? "danger" : "success"}
                />
            </div>

            <div className="dashboard-content-grid">
                <div className="card">
                    <h2>Top Selling Products</h2>
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Product Name</th>
                                    <th>Quantity Sold</th>
                                </tr>
                            </thead>
                            <tbody>
                                {topProducts.length === 0 ? (
                                    <tr><td colSpan="2" className="text-center">No sales yet</td></tr>
                                ) : (
                                    topProducts.map((p, idx) => (
                                        <tr key={idx}>
                                            <td>{p.productName}</td>
                                            <td>{p.totalSold}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="card">
                    <h2>Low Stock Alerts</h2>
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Product</th>
                                    <th>Size</th>
                                    <th>Stock</th>
                                    <th>Threshold</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {lowStock.length === 0 ? (
                                    <tr><td colSpan="5" className="text-center">Stock levels are good ✓</td></tr>
                                ) : (
                                    lowStock.map(item => (
                                        <tr key={item.id}>
                                            <td><strong>{item.productName || `Variant #${item.variantId}`}</strong></td>
                                            <td>{item.size ? <span className="badge badge-warning">{item.size}</span> : '-'}</td>
                                            <td className="text-danger font-bold">{item.quantity}</td>
                                            <td className="text-secondary">{item.lowStockThreshold}</td>
                                            <td>
                                                <span className={`badge ${item.quantity === 0 ? 'badge-danger' : 'badge-warning'}`}>
                                                    {item.quantity === 0 ? 'Out of Stock' : 'Low Stock'}
                                                </span>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
