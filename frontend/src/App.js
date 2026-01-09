import React, { useState, useEffect } from "react";
import "@/App.css";
import axios from "axios";
import { Search, Plus, Edit2, Trash2, Printer, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function App() {
  const [bills, setBills] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [showAddEdit, setShowAddEdit] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [showInvoice, setShowInvoice] = useState(false);
  const [selectedBill, setSelectedBill] = useState(null);
  const [formData, setFormData] = useState({
    customer_name: "",
    mobile: "",
    subtotal: "",
    gst: "",
    total: ""
  });

  useEffect(() => {
    fetchBills();
  }, []);

  const fetchBills = async (search = "") => {
    try {
      setLoading(true);
      const url = search ? `${API}/bills?search=${search}` : `${API}/bills`;
      const response = await axios.get(url);
      setBills(response.data);
    } catch (error) {
      console.error("Error fetching bills:", error);
      toast.error("Failed to fetch bills");
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    const value = e.target.value;
    setSearchTerm(value);
    fetchBills(value);
  };

  const handleAddNew = () => {
    setSelectedBill(null);
    setFormData({
      customer_name: "",
      mobile: "",
      subtotal: "",
      gst: "",
      total: ""
    });
    setShowAddEdit(true);
  };

  const handleEdit = (bill) => {
    setSelectedBill(bill);
    setFormData({
      customer_name: bill.customer_name,
      mobile: bill.mobile,
      subtotal: bill.subtotal,
      gst: bill.gst,
      total: bill.total
    });
    setShowAddEdit(true);
  };

  const handleDeleteClick = (bill) => {
    setSelectedBill(bill);
    setShowDelete(true);
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => {
      const updated = { ...prev, [name]: value };
      
      if (name === "subtotal" || name === "gst") {
        const subtotal = parseFloat(updated.subtotal) || 0;
        const gst = parseFloat(updated.gst) || 0;
        updated.total = (subtotal + gst).toFixed(2);
      }
      
      return updated;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = {
        customer_name: formData.customer_name,
        mobile: formData.mobile,
        subtotal: parseFloat(formData.subtotal),
        gst: parseFloat(formData.gst),
        total: parseFloat(formData.total)
      };

      if (selectedBill) {
        await axios.put(`${API}/bills/${selectedBill.bill_no}`, data);
        toast.success("Bill updated successfully");
      } else {
        await axios.post(`${API}/bills`, data);
        toast.success("Bill created successfully");
      }
      
      setShowAddEdit(false);
      fetchBills(searchTerm);
    } catch (error) {
      console.error("Error saving bill:", error);
      toast.error("Failed to save bill");
    }
  };

  const handleDelete = async () => {
    try {
      await axios.delete(`${API}/bills/${selectedBill.bill_no}`);
      toast.success("Bill deleted successfully");
      setShowDelete(false);
      fetchBills(searchTerm);
    } catch (error) {
      console.error("Error deleting bill:", error);
      toast.error("Failed to delete bill");
    }
  };

  const handlePrint = (bill) => {
    setSelectedBill(bill);
    setShowInvoice(true);
    setTimeout(() => {
      window.print();
    }, 300);
  };

  const formatCurrency = (amount) => {
    return `₹${parseFloat(amount).toFixed(2)}`;
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-IN');
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="dashboard-header" data-testid="dashboard-header">
        <h1 className="text-2xl font-bold" data-testid="dashboard-title">Mangalam Hardware – Billing Dashboard</h1>
      </header>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8">
        {/* Search and Add Section */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
            <Input
              type="text"
              placeholder="Search by Bill No, Customer, or Mobile..."
              value={searchTerm}
              onChange={handleSearch}
              className="pl-10"
              data-testid="search-input"
            />
          </div>
          <Button
            onClick={handleAddNew}
            className="add-bill-btn"
            data-testid="add-bill-btn"
          >
            <Plus className="h-5 w-5 mr-2" />
            Add New Bill
          </Button>
        </div>

        {/* Bills Table */}
        <div className="table-container" data-testid="bills-table-container">
          <table className="bills-table" data-testid="bills-table">
            <thead>
              <tr>
                <th data-testid="header-bill-no">Bill No</th>
                <th data-testid="header-customer">Customer</th>
                <th data-testid="header-mobile">Mobile</th>
                <th data-testid="header-subtotal">Subtotal</th>
                <th data-testid="header-gst">GST</th>
                <th data-testid="header-total">Total</th>
                <th data-testid="header-date">Date</th>
                <th data-testid="header-actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8" className="text-center py-8" data-testid="loading-message">
                    Loading...
                  </td>
                </tr>
              ) : bills.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center py-8" data-testid="no-bills-message">
                    No bills found. Click "Add New Bill" to get started.
                  </td>
                </tr>
              ) : (
                bills.map((bill) => (
                  <tr key={bill.bill_no} data-testid={`bill-row-${bill.bill_no}`}>
                    <td data-testid={`bill-no-${bill.bill_no}`}>{bill.bill_no}</td>
                    <td data-testid={`customer-${bill.bill_no}`}>{bill.customer_name}</td>
                    <td data-testid={`mobile-${bill.bill_no}`}>{bill.mobile}</td>
                    <td data-testid={`subtotal-${bill.bill_no}`}>{formatCurrency(bill.subtotal)}</td>
                    <td data-testid={`gst-${bill.bill_no}`}>{formatCurrency(bill.gst)}</td>
                    <td data-testid={`total-${bill.bill_no}`} className="font-semibold">{formatCurrency(bill.total)}</td>
                    <td data-testid={`date-${bill.bill_no}`}>{formatDate(bill.date)}</td>
                    <td>
                      <div className="flex gap-2 justify-center">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handlePrint(bill)}
                          className="action-btn print-btn"
                          data-testid={`print-btn-${bill.bill_no}`}
                        >
                          <Printer className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEdit(bill)}
                          className="action-btn edit-btn"
                          data-testid={`edit-btn-${bill.bill_no}`}
                        >
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteClick(bill)}
                          className="action-btn delete-btn"
                          data-testid={`delete-btn-${bill.bill_no}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Bill Dialog */}
      <Dialog open={showAddEdit} onOpenChange={setShowAddEdit}>
        <DialogContent data-testid="bill-form-dialog">
          <DialogHeader>
            <DialogTitle data-testid="bill-form-title">
              {selectedBill ? "Edit Bill" : "Add New Bill"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="customer_name">Customer Name *</Label>
              <Input
                id="customer_name"
                name="customer_name"
                value={formData.customer_name}
                onChange={handleFormChange}
                required
                data-testid="input-customer-name"
              />
            </div>
            <div>
              <Label htmlFor="mobile">Mobile Number *</Label>
              <Input
                id="mobile"
                name="mobile"
                value={formData.mobile}
                onChange={handleFormChange}
                required
                pattern="[0-9]{10}"
                maxLength="10"
                data-testid="input-mobile"
              />
            </div>
            <div>
              <Label htmlFor="subtotal">Subtotal (₹) *</Label>
              <Input
                id="subtotal"
                name="subtotal"
                type="number"
                step="0.01"
                value={formData.subtotal}
                onChange={handleFormChange}
                required
                data-testid="input-subtotal"
              />
            </div>
            <div>
              <Label htmlFor="gst">GST (₹) *</Label>
              <Input
                id="gst"
                name="gst"
                type="number"
                step="0.01"
                value={formData.gst}
                onChange={handleFormChange}
                required
                data-testid="input-gst"
              />
            </div>
            <div>
              <Label htmlFor="total">Total (₹)</Label>
              <Input
                id="total"
                name="total"
                type="number"
                step="0.01"
                value={formData.total}
                readOnly
                className="bg-gray-50"
                data-testid="input-total"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowAddEdit(false)} data-testid="cancel-btn">
                Cancel
              </Button>
              <Button type="submit" className="submit-btn" data-testid="submit-btn">
                {selectedBill ? "Update" : "Create"} Bill
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDelete} onOpenChange={setShowDelete}>
        <AlertDialogContent data-testid="delete-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle data-testid="delete-dialog-title">Delete Bill</AlertDialogTitle>
            <AlertDialogDescription data-testid="delete-dialog-description">
              Are you sure you want to delete bill {selectedBill?.bill_no}? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="delete-cancel-btn">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="delete-confirm-btn" data-testid="delete-confirm-btn">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Invoice Print View */}
      {showInvoice && selectedBill && (
        <div className="invoice-overlay" data-testid="invoice-overlay">
          <div className="invoice-container" data-testid="invoice-container">
            <button
              className="invoice-close-btn"
              onClick={() => setShowInvoice(false)}
              data-testid="invoice-close-btn"
            >
              <X className="h-6 w-6" />
            </button>
            <div className="invoice-content" data-testid="invoice-content">
              <div className="invoice-header">
                <h1 data-testid="invoice-shop-name">Mangalam Hardware</h1>
                <p data-testid="invoice-subtitle">Invoice</p>
              </div>
              <div className="invoice-details">
                <div>
                  <p data-testid="invoice-bill-no"><strong>Bill No:</strong> {selectedBill.bill_no}</p>
                  <p data-testid="invoice-date"><strong>Date:</strong> {formatDate(selectedBill.date)}</p>
                </div>
                <div>
                  <p data-testid="invoice-customer"><strong>Customer:</strong> {selectedBill.customer_name}</p>
                  <p data-testid="invoice-mobile"><strong>Mobile:</strong> {selectedBill.mobile}</p>
                </div>
              </div>
              <table className="invoice-table" data-testid="invoice-table">
                <thead>
                  <tr>
                    <th>Description</th>
                    <th className="text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Subtotal</td>
                    <td className="text-right" data-testid="invoice-subtotal">{formatCurrency(selectedBill.subtotal)}</td>
                  </tr>
                  <tr>
                    <td>GST</td>
                    <td className="text-right" data-testid="invoice-gst">{formatCurrency(selectedBill.gst)}</td>
                  </tr>
                  <tr className="invoice-total">
                    <td><strong>Total</strong></td>
                    <td className="text-right" data-testid="invoice-total"><strong>{formatCurrency(selectedBill.total)}</strong></td>
                  </tr>
                </tbody>
              </table>
              <div className="invoice-footer" data-testid="invoice-footer">
                <p>Thank you for your business!</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;