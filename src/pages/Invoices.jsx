import { useState, useEffect } from 'react';
import { invoiceService } from '../services/api';
import { Printer, FileText, ChevronLeft, ChevronRight } from 'lucide-react';
import './Invoices.css';

const Invoices = () => {
    const [invoices, setInvoices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(0);
    const [totalPages, setTotalPages] = useState(1);

    useEffect(() => {
        fetchInvoices(page);
    }, [page]);

    const fetchInvoices = async (pageNumber) => {
        setLoading(true);
        try {
            const response = await invoiceService.getAll(pageNumber, 10);
            setInvoices(response.data.content);
            setTotalPages(response.data.totalPages);
        } catch (error) {
            console.error("Failed to fetch invoices:", error);
        } finally {
            setLoading(false);
        }
    };

    const handlePrint = async (id) => {
        try {
            const response = await invoiceService.print(id);
            const inv = response.data;
            const now = new Date(inv.date).toLocaleString('en-IN');

            const itemRows = inv.items.map(item => {
                const name = (item.productName || 'Item').substring(0, 22);
                const qty = item.quantity;
                const rate = (item.subtotal / item.quantity).toFixed(2);
                const amt = item.subtotal.toFixed(2);
                return `
                    <tr>
                        <td style="text-align:left;padding:2px 0;">${name}</td>
                        <td style="text-align:center;padding:2px 0;">${qty}</td>
                        <td style="text-align:right;padding:2px 0;">${rate}</td>
                        <td style="text-align:right;padding:2px 0;">${amt}</td>
                    </tr>`;
            }).join('');

            const subtotal = inv.subtotal || inv.total;
            const disc = inv.discountAmount || 0;
            const cgst = inv.cgst || 0;
            const sgst = inv.sgst || 0;

            const printWindow = window.open('', '_blank');
            printWindow.document.write(`
<!DOCTYPE html>
<html>
<head>
<title>Receipt #${inv.invoiceId}</title>
<style>
  @page { margin: 0; size: 80mm auto; }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    font-family: 'Courier New', monospace;
    font-size: 12px;
    width: 80mm;
    max-width: 80mm;
    margin: 0 auto;
    padding: 8mm 4mm;
    color: #000;
  }
  .center { text-align: center; }
  .right { text-align: right; }
  .bold { font-weight: bold; }
  .store-name { font-size: 16px; font-weight: bold; letter-spacing: 1px; }
  .divider {
    border: none;
    border-top: 1px dashed #000;
    margin: 6px 0;
  }
  .double-divider {
    border: none;
    border-top: 2px solid #000;
    margin: 6px 0;
  }
  table { width: 100%; border-collapse: collapse; }
  th { text-align: left; padding: 2px 0; font-size: 11px; border-bottom: 1px solid #000; }
  .info-row { display: flex; justify-content: space-between; padding: 1px 0; }
  .total-row { display: flex; justify-content: space-between; padding: 3px 0; font-size: 14px; font-weight: bold; }
  .footer { font-size: 10px; margin-top: 12px; text-align: center; }
</style>
</head>
<body>
  <div class="center">
    <div class="store-name">${inv.storeName || 'RETAIL STORE'}</div>
    <div style="font-size:10px;margin-top:2px;">GSTIN: XXXXXXXXXXXX</div>
    <div style="font-size:10px;">Ph: +91 XXXXXXXXXX</div>
  </div>

  <hr class="double-divider" />

  <div class="info-row">
    <span>Bill No: ${inv.invoiceId}</span>
    <span>${now}</span>
  </div>
  ${inv.customerName ? `<div class="info-row"><span>Customer: ${inv.customerName}</span></div>` : ''}
  ${inv.customerContact ? `<div class="info-row"><span>Phone: ${inv.customerContact}</span></div>` : ''}

  <hr class="divider" />

  <table>
    <thead>
      <tr>
        <th style="text-align:left;">Item</th>
        <th style="text-align:center;">Qty</th>
        <th style="text-align:right;">Rate</th>
        <th style="text-align:right;">Amt</th>
      </tr>
    </thead>
    <tbody>
      ${itemRows}
    </tbody>
  </table>

  <hr class="divider" />

  <div class="info-row">
    <span>Subtotal</span>
    <span>₹${subtotal.toFixed(2)}</span>
  </div>

  ${disc > 0 ? `
  <div class="info-row">
    <span>Discount</span>
    <span>-₹${disc.toFixed(2)}</span>
  </div>` : ''}

  ${cgst > 0 ? `
  <div class="info-row">
    <span>CGST</span>
    <span>₹${cgst.toFixed(2)}</span>
  </div>
  <div class="info-row">
    <span>SGST</span>
    <span>₹${sgst.toFixed(2)}</span>
  </div>` : ''}

  <hr class="double-divider" />

  <div class="total-row">
    <span>TOTAL</span>
    <span>₹${inv.total.toFixed(2)}</span>
  </div>

  <hr class="divider" />

  <div class="info-row">
    <span>Payment:</span>
    <span class="bold">${inv.paymentMethod || 'CASH'}</span>
  </div>

  <div class="footer">
    <hr class="divider" />
    <div style="margin-top:8px;">*** Thank You! Visit Again ***</div>
    <div style="margin-top:4px;font-size:9px;">Items once sold are not returnable</div>
    <div style="font-size:9px;">Subject to local jurisdiction</div>
  </div>
</body>
</html>`);
            printWindow.document.close();
            setTimeout(() => printWindow.print(), 250);
        } catch (error) {
            alert("Failed to fetch printable invoice.");
        }
    };

    if (loading) return <div className="loading">Loading invoices...</div>;

    return (
        <div className="page-container fade-in">
            <div className="page-header">
                <h1><FileText size={20} style={{ verticalAlign: 'middle', marginRight: '8px' }} />Invoice History</h1>
            </div>

            <div className="card full-width-card">
                <div className="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Bill No</th>
                                <th>Date</th>
                                <th>Items</th>
                                <th>Payment</th>
                                <th>Amount</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {invoices.length === 0 ? (
                                <tr><td colSpan="6" className="text-center">No invoices found.</td></tr>
                            ) : (
                                invoices.map(inv => (
                                    <tr key={inv.id}>
                                        <td><strong>#{inv.id}</strong></td>
                                        <td className="text-secondary">{new Date(inv.createdAt).toLocaleDateString('en-IN')}</td>
                                        <td>{inv.items?.length || 0}</td>
                                        <td><span className={`badge ${inv.paymentMethod === 'CASH' ? 'badge-success' : inv.paymentMethod === 'UPI' ? 'badge-primary' : 'badge-warning'}`}>{inv.paymentMethod}</span></td>
                                        <td className="font-bold">₹{inv.totalAmount?.toFixed(2)}</td>
                                        <td>
                                            <button className="btn btn-ghost btn-sm" onClick={() => handlePrint(inv.id)} title="Print Receipt">
                                                <Printer size={14} /> Print
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {totalPages > 1 && (
                    <div className="pagination-controls">
                        <button className="btn btn-ghost btn-sm" disabled={page === 0} onClick={() => setPage(page - 1)}>
                            <ChevronLeft size={14} /> Previous
                        </button>
                        <span className="text-secondary" style={{ fontSize: '0.8rem' }}>Page {page + 1} of {totalPages}</span>
                        <button className="btn btn-ghost btn-sm" disabled={page >= totalPages - 1} onClick={() => setPage(page + 1)}>
                            Next <ChevronRight size={14} />
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Invoices;
