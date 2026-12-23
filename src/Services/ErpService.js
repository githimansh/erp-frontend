import axios from "axios";
const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api/v1.0";
const authHeader = () => { const token = localStorage.getItem("token"); return token ? { Authorization: `Bearer ${token}` } : {}; };
export const getModuleRecords = async (module) => (await axios.get(`${API}/api/erp/${module}`, { headers: authHeader() })).data;
export const saveModuleRecord = async (module, data, id) => (await axios.post(`${API}/api/erp/${module}`, { action: "UPSERT", id, data }, { headers: authHeader() })).data;
export const deleteModuleRecord = async (module, id) => (await axios.post(`${API}/api/erp/${module}`, { action: "DELETE", id }, { headers: authHeader() })).data;

export const checkoutSale = async (payload) => (await axios.post(`${API}/api/erp/pos/checkout`, payload, { headers: authHeader() })).data;
export const adjustStock = async (payload) => (await axios.post(`${API}/api/erp/pos/stock-adjustment`, payload, { headers: authHeader() })).data;
export const getStockLedger = async () => (await axios.get(`${API}/api/erp/pos/stock-ledger`, { headers: authHeader() })).data;
export const getPosInvoices = async () => (await axios.get(`${API}/api/erp/pos/invoices`, { headers: authHeader() })).data;

export const getPurchaseOrders = async () => (await axios.get(`${API}/api/erp/purchase-workflow`, { headers: authHeader() })).data;
export const getPurchaseSuppliers = async () => (await axios.get(`${API}/api/erp/purchase-workflow/suppliers`, { headers: authHeader() })).data;
export const createPurchaseOrder = async (payload) => (await axios.post(`${API}/api/erp/purchase-workflow`, payload, { headers: authHeader() })).data;
export const receivePurchaseOrder = async (id) => (await axios.post(`${API}/api/erp/purchase-workflow/${id}/receive`, {}, { headers: authHeader() })).data;
export const paySupplier = async (payload) => (await axios.post(`${API}/api/erp/purchase-workflow/payments`, payload, { headers: authHeader() })).data;
export const getSupplierLedger = async (supplierId) => (await axios.get(`${API}/api/erp/purchase-workflow/ledger`, { params: supplierId ? { supplierId } : {}, headers: authHeader() })).data;
export const getSupplierPayments = async () => (await axios.get(`${API}/api/erp/purchase-workflow/payments`, { headers: authHeader() })).data;

// Phase 4: returns, customer credit ledger and GST tax invoices
export const getSalesReturns = async () => (await axios.get(`${API}/api/erp/phase4/returns`, { headers: authHeader() })).data;
export const createSalesReturn = async (payload) => (await axios.post(`${API}/api/erp/phase4/returns`, payload, { headers: authHeader() })).data;
export const getGstTaxInvoices = async () => (await axios.get(`${API}/api/erp/phase4/gst/invoices`, { headers: authHeader() })).data;
export const createGstTaxInvoice = async (payload) => (await axios.post(`${API}/api/erp/phase4/gst/invoices`, payload, { headers: authHeader() })).data;


// Phase 5: expenses, accounting, financial statements and GST registers
export const getExpenses = async (params = {}) => (await axios.get(`${API}/api/erp/phase5/expenses`, { params, headers: authHeader() })).data;
export const createExpense = async (payload) => (await axios.post(`${API}/api/erp/phase5/expenses`, payload, { headers: authHeader() })).data;
export const getChartOfAccounts = async () => (await axios.get(`${API}/api/erp/phase5/accounts`, { headers: authHeader() })).data;
export const createAccount = async (payload) => (await axios.post(`${API}/api/erp/phase5/accounts`, payload, { headers: authHeader() })).data;
export const getJournalEntries = async (params = {}) => (await axios.get(`${API}/api/erp/phase5/journals`, { params, headers: authHeader() })).data;
export const createJournalEntry = async (payload) => (await axios.post(`${API}/api/erp/phase5/journals`, payload, { headers: authHeader() })).data;
export const getProfitLoss = async (params) => (await axios.get(`${API}/api/erp/phase5/reports/profit-loss`, { params, headers: authHeader() })).data;
export const getBalanceSheet = async (params) => (await axios.get(`${API}/api/erp/phase5/reports/balance-sheet`, { params, headers: authHeader() })).data;
export const getCashFlow = async (params) => (await axios.get(`${API}/api/erp/phase5/reports/cash-flow`, { params, headers: authHeader() })).data;
export const getHsnRates = async () => (await axios.get(`${API}/api/erp/phase5/gst/hsn-rates`, { headers: authHeader() })).data;
export const saveHsnRate = async (payload) => (await axios.post(`${API}/api/erp/phase5/gst/hsn-rates`, payload, { headers: authHeader() })).data;
export const getGstPeriodSummary = async (params) => (await axios.get(`${API}/api/erp/phase5/gst/summary`, { params, headers: authHeader() })).data;
export const getGstNotes = async () => (await axios.get(`${API}/api/erp/phase5/gst/notes`, { headers: authHeader() })).data;
export const createGstNote = async (payload) => (await axios.post(`${API}/api/erp/phase5/gst/notes`, payload, { headers: authHeader() })).data;


// Phase 6: accounting integrations, opening balances, bank reconciliation and controls
export const getFinancialControlsStatus = async () => (await axios.get(`${API}/api/erp/phase6/status`, { headers: authHeader() })).data;
export const backfillAccounting = async () => (await axios.post(`${API}/api/erp/phase6/integrations/backfill`, {}, { headers: authHeader() })).data;
export const getOpeningBalances = async () => (await axios.get(`${API}/api/erp/phase6/opening-balances`, { headers: authHeader() })).data;
export const postOpeningBalances = async (payload) => (await axios.post(`${API}/api/erp/phase6/opening-balances`, payload, { headers: authHeader() })).data;
export const getBankStatement = async () => (await axios.get(`${API}/api/erp/phase6/bank/statement`, { headers: authHeader() })).data;
export const importBankStatement = async (payload) => (await axios.post(`${API}/api/erp/phase6/bank/statement/import`, payload, { headers: authHeader() })).data;
export const matchBankStatementLine = async (id, payload) => (await axios.post(`${API}/api/erp/phase6/bank/statement/${id}/match`, payload, { headers: authHeader() })).data;
export const getInventoryValuation = async () => (await axios.get(`${API}/api/erp/phase6/inventory/valuation`, { headers: authHeader() })).data;
export const getAuditEvents = async (params = {}) => (await axios.get(`${API}/api/erp/phase6/audit`, { params, headers: authHeader() })).data;
export const getAccountingPeriods = async () => (await axios.get(`${API}/api/erp/phase6/periods`, { headers: authHeader() })).data;
export const closeAccountingPeriod = async (payload) => (await axios.post(`${API}/api/erp/phase6/periods/close`, payload, { headers: authHeader() })).data;


// Phase 7: analytics, multi-store, branch inventory, transfers, barcode and loyalty
export const getBusinessIntelligenceOverview = async () => (await axios.get(`${API}/api/erp/phase7/overview`, { headers: authHeader() })).data;
export const getBusinessIntelligenceStores = async () => (await axios.get(`${API}/api/erp/phase7/stores`, { headers: authHeader() })).data;
export const saveBusinessIntelligenceStore = async (data) => (await axios.post(`${API}/api/erp/phase7/stores`, { data }, { headers: authHeader() })).data;
export const getBusinessIntelligenceEmployees = async () => (await axios.get(`${API}/api/erp/phase7/employees`, { headers: authHeader() })).data;
export const saveBusinessIntelligenceEmployee = async (data) => (await axios.post(`${API}/api/erp/phase7/employees`, { data }, { headers: authHeader() })).data;
export const getBranchInventory = async (storeCode) => (await axios.get(`${API}/api/erp/phase7/branch-inventory`, { params: storeCode ? { storeCode } : {}, headers: authHeader() })).data;
export const adjustBranchInventory = async (payload) => (await axios.post(`${API}/api/erp/phase7/branch-inventory/adjust`, payload, { headers: authHeader() })).data;
export const getStockTransfers = async () => (await axios.get(`${API}/api/erp/phase7/transfers`, { headers: authHeader() })).data;
export const createStockTransfer = async (payload) => (await axios.post(`${API}/api/erp/phase7/transfers`, payload, { headers: authHeader() })).data;
export const dispatchStockTransfer = async (id) => (await axios.post(`${API}/api/erp/phase7/transfers/${id}/dispatch`, {}, { headers: authHeader() })).data;
export const receiveStockTransfer = async (id) => (await axios.post(`${API}/api/erp/phase7/transfers/${id}/receive`, {}, { headers: authHeader() })).data;
export const getBranchStockMovements = async (storeCode) => (await axios.get(`${API}/api/erp/phase7/branch-stock-movements`, { params: storeCode ? { storeCode } : {}, headers: authHeader() })).data;
export const lookupBarcode = async (code) => (await axios.get(`${API}/api/erp/phase7/barcode/lookup`, { params: { code }, headers: authHeader() })).data;
export const createBarcodeLabels = async (data) => (await axios.post(`${API}/api/erp/phase7/barcode/labels`, { data }, { headers: authHeader() })).data;
export const getLoyaltyAccount = async (customerKey) => (await axios.get(`${API}/api/erp/phase7/loyalty/${encodeURIComponent(customerKey)}`, { headers: authHeader() })).data;
export const createLoyaltyEntry = async (payload) => (await axios.post(`${API}/api/erp/phase7/loyalty`, payload, { headers: authHeader() })).data;


// Phase 8: branch POS, role permissions, notifications, profitability and barcode label jobs
export const getBranchOperationsPermissions = async () => (await axios.get(`${API}/api/erp/phase8/permissions`, { headers: authHeader() })).data;
export const getBranchOperationsRoles = async () => (await axios.get(`${API}/api/erp/phase8/roles`, { headers: authHeader() })).data;
export const saveBranchOperationsRole = async (payload) => (await axios.post(`${API}/api/erp/phase8/roles`, payload, { headers: authHeader() })).data;
export const getBranchOperationsUserRoles = async () => (await axios.get(`${API}/api/erp/phase8/user-roles`, { headers: authHeader() })).data;
export const assignBranchOperationsUserRole = async (payload) => (await axios.post(`${API}/api/erp/phase8/user-roles`, payload, { headers: authHeader() })).data;
export const getMyBranchOperationsPermissions = async () => (await axios.get(`${API}/api/erp/phase8/my-permissions`, { headers: authHeader() })).data;
export const branchCheckout = async (payload) => (await axios.post(`${API}/api/erp/phase8/branch-checkout`, payload, { headers: authHeader() })).data;
export const getBranchOperationsBranchInvoices = async (storeCode) => (await axios.get(`${API}/api/erp/phase8/branch-invoices`, { params: storeCode ? { storeCode } : {}, headers: authHeader() })).data;
export const getBranchOperationsProfitability = async (params = {}) => (await axios.get(`${API}/api/erp/phase8/profitability`, { params, headers: authHeader() })).data;
export const getBranchOperationsNotifications = async (storeCode) => (await axios.get(`${API}/api/erp/phase8/notifications`, { params: storeCode ? { storeCode } : {}, headers: authHeader() })).data;
export const generateBranchOperationsStockAlerts = async (storeCode) => (await axios.post(`${API}/api/erp/phase8/notifications/generate-stock-alerts`, { storeCode }, { headers: authHeader() })).data;
export const markBranchOperationsNotificationRead = async (id) => (await axios.post(`${API}/api/erp/phase8/notifications/${id}/read`, {}, { headers: authHeader() })).data;
export const getBranchOperationsBarcodeJobs = async () => (await axios.get(`${API}/api/erp/phase8/barcode-labels`, { headers: authHeader() })).data;
export const createBranchOperationsBarcodeJob = async (payload) => (await axios.post(`${API}/api/erp/phase8/barcode-labels`, payload, { headers: authHeader() })).data;






export const getFinancialReport = async (from,to) =>
  (await axios.get(API+"/api/erp/reports/financial",{params:{from,to},headers:authHeader()})).data;
