/**
 * INVOICE & GST CALCULATOR
 * A professional invoice generator with real-time GST calculations
 *
 * Architecture:
 * 1. State Management (Single Source of Truth)
 * 2. Pure Calculation Functions (No side effects)
 * 3. Event Handlers (User interactions)
 * 4. UI Update Functions (Render state to DOM)
 */

// ============================================
// 1. STATE MANAGEMENT
// ============================================

// This is like your database schema - single source of truth
alert("JavaScript is working!");
const appState = {
    seller: {
        name: "",
        address: "",
        gstin: "",
        state: ""
    },
    buyer: {
        name: "",
        address: "",
        gstin: "",
        state: ""
    },
    invoice: {
        number: "",
        date: "",
        dueDate: ""
    },
    items: [], // Array of { description, quantity, unitPrice, gstRate }
    discount: {
        type: "percentage", // "percentage" or "flat"
        amount: 0
    },
    theme: "light"
};

// ============================================
// 2. CALCULATION FUNCTIONS (Pure Functions)
// ============================================

/**
 * Calculate GST for a single item
 * Input: { quantity, unitPrice, gstRate }
 * Output: { taxableValue, gstAmount, totalWithGST }
 */
function calculateItemGST(item) {
    const taxableValue = item.quantity * item.unitPrice;
    const gstAmount = (taxableValue * item.gstRate) / 100;
    const totalWithGST = taxableValue + gstAmount;

    return {
        taxableValue,
        gstAmount,
        totalWithGST,
        gstRate: item.gstRate
    };
}

/**
 * Detect GST Type: CGST+SGST (Intrastate) or IGST (Interstate)
 *
 * Rules:
 * - If seller state == buyer state → Intrastate (CGST + SGST)
 * - If seller state != buyer state → Interstate (IGST)
 *
 * When intrastate: CGST = SGST = GST/2
 * When interstate: IGST = GST (100%)
 */
function detectGSTType(sellerState, buyerState) {
    if (!sellerState || !buyerState) return null;

    return sellerState === buyerState ? "INTRASTATE" : "INTERSTATE";
}

/**
 * Calculate totals for all items
 * Returns: { subtotal, totalGST, cgst, sgst, igst, gstType, discount, grandTotal }
 */
function calculateTotals() {
    const gstType = detectGSTType(appState.seller.state, appState.buyer.state);

    let subtotal = 0;
    let totalGST = 0;
    let cgst = 0;
    let sgst = 0;
    let igst = 0;

    // Sum up all items
    appState.items.forEach(item => {
        const calculation = calculateItemGST(item);
        subtotal += calculation.taxableValue;
        totalGST += calculation.gstAmount;

        // Split GST based on type
        if (gstType === "INTRASTATE") {
            cgst += calculation.gstAmount / 2;
            sgst += calculation.gstAmount / 2;
        } else if (gstType === "INTERSTATE") {
            igst += calculation.gstAmount;
        }
    });

    // Apply discount
    let discountAmount = 0;
    if (appState.discount.amount > 0) {
        if (appState.discount.type === "percentage") {
            discountAmount = (subtotal * appState.discount.amount) / 100;
        } else {
            discountAmount = appState.discount.amount;
        }
    }

    const grandTotal = subtotal - discountAmount + totalGST;

    return {
        subtotal: Math.round(subtotal * 100) / 100,
        totalGST: Math.round(totalGST * 100) / 100,
        cgst: Math.round(cgst * 100) / 100,
        sgst: Math.round(sgst * 100) / 100,
        igst: Math.round(igst * 100) / 100,
        gstType,
        discountAmount: Math.round(discountAmount * 100) / 100,
        grandTotal: Math.round(grandTotal * 100) / 100
    };
}

/**
 * Format currency for display
 */
function formatCurrency(value) {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 2
    }).format(value);
}

/**
 * Format date to DD/MM/YYYY
 */
function formatDate(dateString) {
    if (!dateString) return "-";
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN');
}

// ============================================
// 3. DOM MANIPULATION & STATE SYNC
// ============================================

/**
 * Sync input fields with state
 * Called on every input change
 */
function updateStateFromInputs() {
    // Seller details
    appState.seller.name = document.getElementById('sellerName').value;
    appState.seller.address = document.getElementById('sellerAddress').value;
    appState.seller.gstin = document.getElementById('sellerGSTIN').value;
    appState.seller.state = document.getElementById('sellerState').value;

    // Buyer details
    appState.buyer.name = document.getElementById('buyerName').value;
    appState.buyer.address = document.getElementById('buyerAddress').value;
    appState.buyer.gstin = document.getElementById('buyerGSTIN').value;
    appState.buyer.state = document.getElementById('buyerState').value;

    // Invoice details
    appState.invoice.number = document.getElementById('invoiceNumber').value;
    appState.invoice.date = document.getElementById('invoiceDate').value;
    appState.invoice.dueDate = document.getElementById('dueDate').value;

    // Discount
    appState.discount.type = document.getElementById('discountType').value;
    appState.discount.amount = parseFloat(document.getElementById('discountAmount').value) || 0;
}

/**
 * Update invoice preview with current state
 * This is the "render" function - updates all preview elements
 */
function updateInvoicePreview() {
    // Update seller info
    document.getElementById('previewSellerName').textContent = appState.seller.name || 'Your Business Name';
    document.getElementById('previewSellerAddress').textContent = appState.seller.address || 'Address';
    document.getElementById('previewSellerGSTIN').textContent = appState.seller.gstin
        ? `GSTIN: ${appState.seller.gstin}`
        : 'GSTIN: XXXXXXXXXXXXXXXX';

    // Update invoice meta
    document.getElementById('previewInvoiceNumber').textContent = appState.invoice.number || '-';
    document.getElementById('previewInvoiceDate').textContent = formatDate(appState.invoice.date);
    document.getElementById('previewDueDate').textContent = formatDate(appState.invoice.dueDate);

    // Update buyer info
    document.getElementById('previewBuyerName').textContent = appState.buyer.name || '-';
    document.getElementById('previewBuyerAddress').textContent = appState.buyer.address || '-';
    document.getElementById('previewBuyerGSTIN').textContent = appState.buyer.gstin
        ? `GSTIN: ${appState.buyer.gstin}`
        : '';

    // Update items table
    renderInvoiceItems();

    // Update summary
    updateInvoiceSummary();
}

/**
 * Render items in invoice preview
 */
function renderInvoiceItems() {
    const invoiceItemsBody = document.getElementById('invoiceItemsBody');
    invoiceItemsBody.innerHTML = '';

    appState.items.forEach(item => {
        const calc = calculateItemGST(item);
        const row = document.createElement('tr');
        row.innerHTML = `
      <td>${item.description || '-'}</td>
      <td style="text-align: right;">${item.quantity || 0}</td>
      <td style="text-align: right;">${formatCurrency(item.unitPrice || 0)}</td>
      <td style="text-align: right;">${formatCurrency(calc.taxableValue)}</td>
      <td style="text-align: right;">${item.gstRate}%</td>
      <td style="text-align: right;">${formatCurrency(calc.gstAmount)}</td>
      <td style="text-align: right;">${formatCurrency(calc.totalWithGST)}</td>
    `;
        invoiceItemsBody.appendChild(row);
    });
}

/**
 * Update summary section with calculations
 */
function updateInvoiceSummary() {
    const totals = calculateTotals();

    // Update subtotal
    document.getElementById('summarySubtotal').textContent = formatCurrency(totals.subtotal);

    // Update discount (show only if > 0)
    const discountRow = document.getElementById('discountRow');
    if (totals.discountAmount > 0) {
        discountRow.style.display = 'flex';
        document.getElementById('summaryDiscount').textContent = `-${formatCurrency(totals.discountAmount)}`;
    } else {
        discountRow.style.display = 'none';
    }

    // Update GST breakdown based on type
    const cgstRow = document.getElementById('cgstRow');
    const sgstRow = document.getElementById('sgstRow');
    const igstRow = document.getElementById('igstRow');

    if (totals.gstType === "INTRASTATE") {
        cgstRow.style.display = 'flex';
        sgstRow.style.display = 'flex';
        igstRow.style.display = 'none';
        document.getElementById('summaryCGST').textContent = formatCurrency(totals.cgst);
        document.getElementById('summarySGST').textContent = formatCurrency(totals.sgst);
    } else if (totals.gstType === "INTERSTATE") {
        cgstRow.style.display = 'none';
        sgstRow.style.display = 'none';
        igstRow.style.display = 'flex';
        document.getElementById('summaryIGST').textContent = formatCurrency(totals.igst);
    } else {
        cgstRow.style.display = 'none';
        sgstRow.style.display = 'none';
        igstRow.style.display = 'none';
    }

    // Update grand total
    document.getElementById('summaryTotal').textContent = formatCurrency(totals.grandTotal);
}

/**
 * Render items table in input panel
 */
function renderItemsTable() {
    const itemsTableBody = document.getElementById('itemsTableBody');
    itemsTableBody.innerHTML = '';

    appState.items.forEach((item, index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
      <td><input type="text" class="item-description" value="${item.description || ''}" placeholder="Item description"></td>
      <td><input type="number" class="item-quantity" value="${item.quantity || 1}" min="1" style="width: 80px;"></td>
      <td><input type="number" class="item-price" value="${item.unitPrice || 0}" min="0" step="0.01" style="width: 120px;"></td>
      <td>
        <select class="item-gst">
          <option value="0" ${item.gstRate === 0 ? 'selected' : ''}>0%</option>
          <option value="5" ${item.gstRate === 5 ? 'selected' : ''}>5%</option>
          <option value="12" ${item.gstRate === 12 ? 'selected' : ''}>12%</option>
          <option value="18" ${item.gstRate === 18 ? 'selected' : ''}>18%</option>
          <option value="28" ${item.gstRate === 28 ? 'selected' : ''}>28%</option>
        </select>
      </td>
      <td><button class="btn btn-danger delete-item" data-index="${index}">Delete</button></td>
    `;
        itemsTableBody.appendChild(row);

        // Attach event listeners to inputs
        const inputs = row.querySelectorAll('input, select');
        inputs.forEach(input => {
            input.addEventListener('change', () => {
                appState.items[index] = {
                    description: row.querySelector('.item-description').value,
                    quantity: parseFloat(row.querySelector('.item-quantity').value) || 1,
                    unitPrice: parseFloat(row.querySelector('.item-price').value) || 0,
                    gstRate: parseFloat(row.querySelector('.item-gst').value) || 0
                };
                updateInvoicePreview();
            });

            input.addEventListener('input', () => {
                appState.items[index] = {
                    description: row.querySelector('.item-description').value,
                    quantity: parseFloat(row.querySelector('.item-quantity').value) || 1,
                    unitPrice: parseFloat(row.querySelector('.item-price').value) || 0,
                    gstRate: parseFloat(row.querySelector('.item-gst').value) || 0
                };
                updateInvoicePreview();
            });
        });

        // Delete button
        row.querySelector('.delete-item').addEventListener('click', () => {
            appState.items.splice(index, 1);
            renderItemsTable();
            updateInvoicePreview();
        });
    });
}

// ============================================
// 4. EVENT HANDLERS
// ============================================

/**
 * Initialize all event listeners
 */
function initializeEventListeners() {
    // Global input listeners - update state and re-render
    const inputFields = document.querySelectorAll('.input-field');
    inputFields.forEach(field => {
        field.addEventListener('input', () => {
            updateStateFromInputs();
            updateInvoicePreview();
        });
        field.addEventListener('change', () => {
            updateStateFromInputs();
            updateInvoicePreview();
        });
    });

    // Add item button
    document.getElementById('addItemBtn').addEventListener('click', () => {
        appState.items.push({
            description: '',
            quantity: 1,
            unitPrice: 0,
            gstRate: 18
        });
        renderItemsTable();
        updateInvoicePreview();
    });

    // Print button
    document.getElementById('printBtn').addEventListener('click', () => {
        window.print();
    });

    // Reset button
    document.getElementById('resetBtn').addEventListener('click', () => {
        if (confirm('Are you sure you want to reset all data?')) {
            appState.items = [];
            document.getElementById('sellerName').value = '';
            document.getElementById('sellerAddress').value = '';
            document.getElementById('sellerGSTIN').value = '';
            document.getElementById('sellerState').value = '';
            document.getElementById('buyerName').value = '';
            document.getElementById('buyerAddress').value = '';
            document.getElementById('buyerGSTIN').value = '';
            document.getElementById('buyerState').value = '';
            document.getElementById('invoiceNumber').value = '';
            document.getElementById('invoiceDate').value = '';
            document.getElementById('dueDate').value = '';
            document.getElementById('discountAmount').value = '0';
            document.getElementById('discountType').value = 'percentage';
            updateStateFromInputs();
            renderItemsTable();
            updateInvoicePreview();
        }
    });

    // Theme selector
    document.querySelectorAll('.theme-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            // Remove active from all
            document.querySelectorAll('.theme-btn').forEach(b => b.classList.remove('active'));
            // Add active to clicked
            e.target.classList.add('active');

            const theme = e.target.dataset.theme;
            document.body.classList.remove('light-theme', 'dark-theme', 'mint-theme', 'slate-theme');

            if (theme !== 'light') {
                document.body.classList.add(`${theme}-theme`);
            }

            appState.theme = theme;
            localStorage.setItem('invoiceTheme', theme);
        });
    });
}

// ============================================
// 5. INITIALIZATION
// ============================================

function init() {
    console.log('✨ Invoice GST Calculator initialized');

    // Load saved theme from localStorage
    const savedTheme = localStorage.getItem('invoiceTheme') || 'light';
    appState.theme = savedTheme;

    if (savedTheme !== 'light') {
        document.body.classList.add(`${savedTheme}-theme`);
        document.querySelector(`[data-theme="${savedTheme}"]`).classList.add('active');
    }

    // Initialize tables
    renderItemsTable();
    updateInvoicePreview();

    // Attach event listeners
    initializeEventListeners();
}

// Start the app when DOM is ready
document.addEventListener('DOMContentLoaded', init);
// console.log("JS connected successfully");