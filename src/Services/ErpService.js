import api from "./api.js";
export const getModuleRecords = async (module) => (await api.get(`/api/erp/${module}`)).data;
export const saveModuleRecord = async (module, data, id) => (await api.post(`/api/erp/${module}`, { action: "UPSERT", id, data })).data;
export const deleteModuleRecord = async (module, id) => (await api.post(`/api/erp/${module}`, { action: "DELETE", id })).data;

export const checkoutSale = async (payload) => (await api.post(`/api/erp/pos/checkout`, payload)).data;
export const adjustStock = async (payload) => (await api.post(`/api/erp/pos/stock-adjustment`, payload)).data;
export const getStockLedger = async () => (await api.get(`/api/erp/pos/stock-ledger`)).data;
export const getPosInvoices = async () => (await api.get(`/api/erp/pos/invoices`)).data;

export const getPurchaseOrders = async () => (await api.get(`/api/erp/purchase-workflow`)).data;
export const getPurchaseSuppliers = async () => (await api.get(`/api/erp/purchase-workflow/suppliers`)).data;
export const createPurchaseOrder = async (payload) => (await api.post(`/api/erp/purchase-workflow`, payload)).data;
export const receivePurchaseOrder = async (id) => (await api.post(`/api/erp/purchase-workflow/${id}/receive`, {})).data;
export const paySupplier = async (payload) => (await api.post(`/api/erp/purchase-workflow/payments`, payload)).data;
export const getSupplierLedger = async (supplierId) => (await api.get(`/api/erp/purchase-workflow/ledger`, { params: supplierId ? { supplierId } : {} })).data;
export const getSupplierPayments = async () => (await api.get(`/api/erp/purchase-workflow/payments`)).data;

// Phase 4: returns, customer credit ledger and GST tax invoices
export const getSalesReturns = async () => (await api.get(`/api/erp/phase4/returns`)).data;
export const createSalesReturn = async (payload) => (await api.post(`/api/erp/phase4/returns`, payload)).data;
export const getGstTaxInvoices = async () => (await api.get(`/api/erp/phase4/gst/invoices`)).data;
export const createGstTaxInvoice = async (payload) => (await api.post(`/api/erp/phase4/gst/invoices`, payload)).data;


// Phase 5: expenses, accounting, financial statements and GST registers
export const getExpenses = async (params = {}) => (await api.get(`/api/erp/phase5/expenses`, { params })).data;
export const createExpense = async (payload) => (await api.post(`/api/erp/phase5/expenses`, payload)).data;
export const getChartOfAccounts = async () => (await api.get(`/api/erp/phase5/accounts`)).data;
export const createAccount = async (payload) => (await api.post(`/api/erp/phase5/accounts`, payload)).data;
export const getJournalEntries = async (params = {}) => (await api.get(`/api/erp/phase5/journals`, { params })).data;
export const createJournalEntry = async (payload) => (await api.post(`/api/erp/phase5/journals`, payload)).data;
export const getProfitLoss = async (params) => (await api.get(`/api/erp/phase5/reports/profit-loss`, { params })).data;
export const getBalanceSheet = async (params) => (await api.get(`/api/erp/phase5/reports/balance-sheet`, { params })).data;
export const getCashFlow = async (params) => (await api.get(`/api/erp/phase5/reports/cash-flow`, { params })).data;
export const getHsnRates = async () => (await api.get(`/api/erp/phase5/gst/hsn-rates`)).data;
export const saveHsnRate = async (payload) => (await api.post(`/api/erp/phase5/gst/hsn-rates`, payload)).data;
export const getGstPeriodSummary = async (params) => (await api.get(`/api/erp/phase5/gst/summary`, { params })).data;
export const getGstNotes = async () => (await api.get(`/api/erp/phase5/gst/notes`)).data;
export const createGstNote = async (payload) => (await api.post(`/api/erp/phase5/gst/notes`, payload)).data;


// Phase 6: accounting integrations, opening balances, bank reconciliation and controls
export const getFinancialControlsStatus = async () => (await api.get(`/api/erp/phase6/status`)).data;
export const backfillAccounting = async () => (await api.post(`/api/erp/phase6/integrations/backfill`, {})).data;
export const getOpeningBalances = async () => (await api.get(`/api/erp/phase6/opening-balances`)).data;
export const postOpeningBalances = async (payload) => (await api.post(`/api/erp/phase6/opening-balances`, payload)).data;
export const getBankStatement = async () => (await api.get(`/api/erp/phase6/bank/statement`)).data;
export const importBankStatement = async (payload) => (await api.post(`/api/erp/phase6/bank/statement/import`, payload)).data;
export const matchBankStatementLine = async (id, payload) => (await api.post(`/api/erp/phase6/bank/statement/${id}/match`, payload)).data;
export const getInventoryValuation = async () => (await api.get(`/api/erp/phase6/inventory/valuation`)).data;
export const getAuditEvents = async (params = {}) => (await api.get(`/api/erp/phase6/audit`, { params })).data;
export const getAccountingPeriods = async () => (await api.get(`/api/erp/phase6/periods`)).data;
export const closeAccountingPeriod = async (payload) => (await api.post(`/api/erp/phase6/periods/close`, payload)).data;


// Phase 7: analytics, multi-store, branch inventory, transfers, barcode and loyalty
export const getBusinessIntelligenceOverview = async () => (await api.get(`/api/erp/phase7/overview`)).data;
export const getBusinessIntelligenceStores = async () => (await api.get(`/api/erp/phase7/stores`)).data;
export const saveBusinessIntelligenceStore = async (data) => (await api.post(`/api/erp/phase7/stores`, { data })).data;
export const getBusinessIntelligenceEmployees = async () => (await api.get(`/api/erp/phase7/employees`)).data;
export const saveBusinessIntelligenceEmployee = async (data) => (await api.post(`/api/erp/phase7/employees`, { data })).data;
export const getBranchInventory = async (storeCode) => (await api.get(`/api/erp/phase7/branch-inventory`, { params: storeCode ? { storeCode } : {} })).data;
export const adjustBranchInventory = async (payload) => (await api.post(`/api/erp/phase7/branch-inventory/adjust`, payload)).data;
export const getStockTransfers = async () => (await api.get(`/api/erp/phase7/transfers`)).data;
export const createStockTransfer = async (payload) => (await api.post(`/api/erp/phase7/transfers`, payload)).data;
export const dispatchStockTransfer = async (id) => (await api.post(`/api/erp/phase7/transfers/${id}/dispatch`, {})).data;
export const receiveStockTransfer = async (id) => (await api.post(`/api/erp/phase7/transfers/${id}/receive`, {})).data;
export const getBranchStockMovements = async (storeCode) => (await api.get(`/api/erp/phase7/branch-stock-movements`, { params: storeCode ? { storeCode } : {} })).data;
export const lookupBarcode = async (code) => (await api.get(`/api/erp/phase7/barcode/lookup`, { params: { code } })).data;
export const createBarcodeLabels = async (data) => (await api.post(`/api/erp/phase7/barcode/labels`, { data })).data;
export const getLoyaltyAccount = async (customerKey) => (await api.get(`/api/erp/phase7/loyalty/${encodeURIComponent(customerKey)}`)).data;
export const createLoyaltyEntry = async (payload) => (await api.post(`/api/erp/phase7/loyalty`, payload)).data;


// Phase 8: branch POS, role permissions, notifications, profitability and barcode label jobs
export const getBranchOperationsPermissions = async () => (await api.get(`/api/erp/phase8/permissions`)).data;
export const getBranchOperationsRoles = async () => (await api.get(`/api/erp/phase8/roles`)).data;
export const saveBranchOperationsRole = async (payload) => (await api.post(`/api/erp/phase8/roles`, payload)).data;
export const getBranchOperationsUserRoles = async () => (await api.get(`/api/erp/phase8/user-roles`)).data;
export const assignBranchOperationsUserRole = async (payload) => (await api.post(`/api/erp/phase8/user-roles`, payload)).data;
export const getMyBranchOperationsPermissions = async () => (await api.get(`/api/erp/phase8/my-permissions`)).data;
export const branchCheckout = async (payload) => (await api.post(`/api/erp/phase8/branch-checkout`, payload)).data;
export const getBranchOperationsBranchInvoices = async (storeCode) => (await api.get(`/api/erp/phase8/branch-invoices`, { params: storeCode ? { storeCode } : {} })).data;
export const getBranchOperationsProfitability = async (params = {}) => (await api.get(`/api/erp/phase8/profitability`, { params })).data;
export const getBranchOperationsNotifications = async (storeCode) => (await api.get(`/api/erp/phase8/notifications`, { params: storeCode ? { storeCode } : {} })).data;
export const generateBranchOperationsStockAlerts = async (storeCode) => (await api.post(`/api/erp/phase8/notifications/generate-stock-alerts`, { storeCode })).data;
export const markBranchOperationsNotificationRead = async (id) => (await api.post(`/api/erp/phase8/notifications/${id}/read`, {})).data;
export const getBranchOperationsBarcodeJobs = async () => (await api.get(`/api/erp/phase8/barcode-labels`)).data;
export const createBranchOperationsBarcodeJob = async (payload) => (await api.post(`/api/erp/phase8/barcode-labels`, payload)).data;






export const getFinancialReport = async (from,to) =>
  (await api.get("/api/erp/reports/financial",{params:{from,to}})).data;
