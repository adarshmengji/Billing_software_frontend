import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Package, ShoppingCart, FileText } from 'lucide-react';
import './Sidebar.css';

const Sidebar = () => {
    return (
        <aside className="sidebar">
            <div className="sidebar-header">
                <ShoppingCart className="logo-icon" size={28} />
                <h2 className="logo-text">RetailPOS</h2>
            </div>

            <nav className="sidebar-nav">
                <NavLink
                    to="/dashboard"
                    className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                >
                    <LayoutDashboard size={20} />
                    <span>Dashboard</span>
                </NavLink>

                <NavLink
                    to="/products"
                    className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                >
                    <Package size={20} />
                    <span>Products</span>
                </NavLink>

                <NavLink
                    to="/pos"
                    className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                >
                    <ShoppingCart size={20} />
                    <span>Point of Sale</span>
                </NavLink>

                <NavLink
                    to="/invoices"
                    className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                >
                    <FileText size={20} />
                    <span>Invoices</span>
                </NavLink>
            </nav>
        </aside>
    );
};

export default Sidebar;
