import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Ban,
  CheckCircle,
  Lock,
  Mail,
  Phone,
  RefreshCw,
  Search,
  ShoppingBag,
  Trash2,
  Unlock,
  User,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import { useI18n } from '../lib/i18nWrapper';
import type { ClientAccount, ClientOrderView } from '../types';

interface AdminAccountsManagerProps {
  onDataUpdated: () => void;
}

type AccountFilter = 'all' | 'active' | 'suspended' | 'pending_activation';

export const AdminAccountsManager: React.FC<AdminAccountsManagerProps> = ({ onDataUpdated }) => {
  const { t, isRtl } = useI18n();
  const [accounts, setAccounts] = useState<ClientAccount[]>([]);
  const [filteredAccounts, setFilteredAccounts] = useState<ClientAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<AccountFilter>('all');
  const [selectedAccount, setSelectedAccount] = useState<ClientAccount | null>(null);
  const [accountDetails, setAccountDetails] = useState<{
    orders: ClientOrderView[];
  } | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [confirmAction, setConfirmAction] = useState<{
    type: 'suspend' | 'reactivate' | 'delete';
    account: ClientAccount;
  } | null>(null);

  // Load all client accounts
  const loadAccounts = async () => {
    setLoading(true);
    try {
      const response = await api.get('/admin/clients');
      setAccounts(response.clients || []);
      setFilteredAccounts(response.clients || []);
    } catch (error) {
      console.error('Failed to load accounts:', error);
    } finally {
      setLoading(false);
    }
  };

  // Load account details (orders)
  const loadAccountDetails = async (accountId: string) => {
    setLoadingDetails(true);
    try {
      const response = await api.get(`/client/orders`);
      // Filter orders for this specific client
      const clientOrders = response.orders?.filter((o: ClientOrderView) => o.userId === accountId) || [];
      setAccountDetails({ orders: clientOrders });
    } catch (error) {
      console.error('Failed to load account details:', error);
      setAccountDetails({ orders: [] });
    } finally {
      setLoadingDetails(false);
    }
  };

  // Filter and search accounts
  useEffect(() => {
    let filtered = [...accounts];

    // Apply status filter
    if (filterStatus !== 'all') {
      filtered = filtered.filter((acc) => acc.accountStatus === filterStatus);
    }

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (acc) =>
          acc.name.toLowerCase().includes(query) ||
          acc.email.toLowerCase().includes(query) ||
          acc.phone?.toLowerCase().includes(query)
      );
    }

    setFilteredAccounts(filtered);
  }, [accounts, filterStatus, searchQuery]);

  // Handle account action
  const handleAccountAction = async (
    action: 'suspend' | 'reactivate' | 'delete',
    account: ClientAccount
  ) => {
    setActionLoading(true);
    try {
      if (action === 'suspend') {
        await api.post(`/admin/clients/${account.id}/suspend`, {
          reason: 'Suspended by admin',
        });
      } else if (action === 'reactivate') {
        await api.post(`/admin/clients/${account.id}/reactivate`, {});
      } else if (action === 'delete') {
        await api.delete(`/admin/clients/${account.id}`);
        setSelectedAccount(null);
        setAccountDetails(null);
      }

      // Reload accounts
      await loadAccounts();
      onDataUpdated();
      setConfirmAction(null);
    } catch (error: any) {
      console.error(`Failed to ${action} account:`, error);
      alert(error.response?.data?.error || `Failed to ${action} account`);
    } finally {
      setActionLoading(false);
    }
  };

  // Open account details
  const openAccountDetails = (account: ClientAccount) => {
    setSelectedAccount(account);
    loadAccountDetails(account.id);
  };

  // Initial load
  useEffect(() => {
    loadAccounts();
  }, []);

  // Calculate statistics
  const stats = {
    total: accounts.length,
    active: accounts.filter((a) => a.accountStatus === 'active').length,
    suspended: accounts.filter((a) => a.accountStatus === 'suspended').length,
    pending: accounts.filter((a) => a.accountStatus === 'pending_activation').length,
  };

  return (
    <div className={`space-y-6 ${isRtl ? 'rtl' : 'ltr'}`}>
      {/* Header */}
      <div className="flex flex-col gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            {isRtl ? 'إدارة حسابات العملاء' : 'Client Accounts Management'}
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            {isRtl
              ? 'عرض وإدارة جميع حسابات العملاء - تعليق، إرجاع، أو حذف الحسابات'
              : 'View and manage all client accounts - suspend, reactivate, or delete accounts'}
          </p>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-600">
                  {isRtl ? 'إجمالي الحسابات' : 'Total Accounts'}
                </p>
                <p className="text-2xl font-bold text-blue-900">{stats.total}</p>
              </div>
              <User className="w-8 h-8 text-blue-600" />
            </div>
          </div>

          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-green-600">
                  {isRtl ? 'حسابات نشطة' : 'Active Accounts'}
                </p>
                <p className="text-2xl font-bold text-green-900">{stats.active}</p>
              </div>
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
          </div>

          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-red-600">
                  {isRtl ? 'حسابات معلقة' : 'Suspended Accounts'}
                </p>
                <p className="text-2xl font-bold text-red-900">{stats.suspended}</p>
              </div>
              <Ban className="w-8 h-8 text-red-600" />
            </div>
          </div>

          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-yellow-600">
                  {isRtl ? 'بانتظار التفعيل' : 'Pending Activation'}
                </p>
                <p className="text-2xl font-bold text-yellow-900">{stats.pending}</p>
              </div>
              <AlertCircle className="w-8 h-8 text-yellow-600" />
            </div>
          </div>
        </div>

        {/* Filters and Search */}
        <div className="flex flex-col md:flex-row gap-4">
          {/* Search */}
          <div className="flex-1">
            <div className="relative">
              <Search className={`absolute top-3 ${isRtl ? 'right-3' : 'left-3'} w-5 h-5 text-gray-400`} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  isRtl ? 'بحث بالاسم، البريد، أو الهاتف...' : 'Search by name, email, or phone...'
                }
                className={`w-full ${isRtl ? 'pr-10' : 'pl-10'} py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
              />
            </div>
          </div>

          {/* Status Filter */}
          <div className="flex gap-2">
            {(['all', 'active', 'suspended', 'pending_activation'] as AccountFilter[]).map((status) => (
              <button
                key={status}
                onClick={() => setFilterStatus(status)}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  filterStatus === status
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {status === 'all' && (isRtl ? 'الكل' : 'All')}
                {status === 'active' && (isRtl ? 'نشط' : 'Active')}
                {status === 'suspended' && (isRtl ? 'معلق' : 'Suspended')}
                {status === 'pending_activation' && (isRtl ? 'بانتظار التفعيل' : 'Pending')}
              </button>
            ))}
          </div>

          {/* Refresh */}
          <button
            onClick={loadAccounts}
            disabled={loading}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Accounts Table */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
        </div>
      ) : filteredAccounts.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <User className="w-12 h-12 text-gray-400 mx-auto mb-3" />
          <p className="text-gray-600">
            {isRtl ? 'لا توجد حسابات مطابقة للبحث' : 'No accounts match your search'}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {isRtl ? 'العميل' : 'Client'}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {isRtl ? 'البريد الإلكتروني' : 'Email'}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {isRtl ? 'الحالة' : 'Status'}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {isRtl ? 'الطلبات' : 'Orders'}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {isRtl ? 'تاريخ التسجيل' : 'Created'}
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {isRtl ? 'الإجراءات' : 'Actions'}
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredAccounts.map((account) => (
                  <tr key={account.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10 bg-blue-100 rounded-full flex items-center justify-center">
                          <User className="w-5 h-5 text-blue-600" />
                        </div>
                        <div className={isRtl ? 'mr-4' : 'ml-4'}>
                          <div className="text-sm font-medium text-gray-900">{account.name}</div>
                          {account.phone && (
                            <div className="text-sm text-gray-500 flex items-center gap-1">
                              <Phone className="w-3 h-3" />
                              {account.phone}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 flex items-center gap-2">
                        <Mail className="w-4 h-4 text-gray-400" />
                        {account.email}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          account.accountStatus === 'active'
                            ? 'bg-green-100 text-green-800'
                            : account.accountStatus === 'suspended'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-yellow-100 text-yellow-800'
                        }`}
                      >
                        {account.accountStatus === 'active' && (isRtl ? 'نشط' : 'Active')}
                        {account.accountStatus === 'suspended' && (isRtl ? 'معلق' : 'Suspended')}
                        {account.accountStatus === 'pending_activation' &&
                          (isRtl ? 'بانتظار التفعيل' : 'Pending')}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2 text-sm">
                        <ShoppingBag className="w-4 h-4 text-gray-400" />
                        <span className="text-gray-900 font-medium">{account.activeOrders || 0}</span>
                        <span className="text-gray-500">/ {account.totalOrders || 0}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(account.createdAt).toLocaleDateString(isRtl ? 'ar' : 'en')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        onClick={() => openAccountDetails(account)}
                        className="text-blue-600 hover:text-blue-900 mr-3"
                      >
                        {isRtl ? 'عرض التفاصيل' : 'View Details'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Account Details Modal */}
      {selectedAccount && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-white bg-opacity-20 p-2 rounded-lg">
                  <User className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">{selectedAccount.name}</h3>
                  <p className="text-blue-100 text-sm">{selectedAccount.email}</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setSelectedAccount(null);
                  setAccountDetails(null);
                }}
                className="text-white hover:bg-white hover:bg-opacity-20 p-2 rounded-lg transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-180px)]">
              {/* Account Info */}
              <div className="bg-gray-50 rounded-lg p-4 mb-6">
                <h4 className="font-semibold text-gray-900 mb-3">
                  {isRtl ? 'معلومات الحساب' : 'Account Information'}
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-500">{isRtl ? 'الحالة' : 'Status'}</p>
                    <p className="font-medium text-gray-900">
                      {selectedAccount.accountStatus === 'active' && (isRtl ? 'نشط' : 'Active')}
                      {selectedAccount.accountStatus === 'suspended' && (isRtl ? 'معلق' : 'Suspended')}
                      {selectedAccount.accountStatus === 'pending_activation' &&
                        (isRtl ? 'بانتظار التفعيل' : 'Pending Activation')}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">{isRtl ? 'رقم الهاتف' : 'Phone'}</p>
                    <p className="font-medium text-gray-900">{selectedAccount.phone || '-'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">{isRtl ? 'تاريخ التسجيل' : 'Created At'}</p>
                    <p className="font-medium text-gray-900">
                      {new Date(selectedAccount.createdAt).toLocaleString(isRtl ? 'ar' : 'en')}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">{isRtl ? 'تاريخ التفعيل' : 'Activated At'}</p>
                    <p className="font-medium text-gray-900">
                      {selectedAccount.activatedAt
                        ? new Date(selectedAccount.activatedAt).toLocaleString(isRtl ? 'ar' : 'en')
                        : '-'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Orders */}
              <div className="mb-6">
                <h4 className="font-semibold text-gray-900 mb-3">
                  {isRtl ? 'الطلبات' : 'Orders'} ({accountDetails?.orders.length || 0})
                </h4>
                {loadingDetails ? (
                  <div className="flex items-center justify-center py-8">
                    <RefreshCw className="w-6 h-6 text-blue-600 animate-spin" />
                  </div>
                ) : accountDetails?.orders && accountDetails.orders.length > 0 ? (
                  <div className="space-y-3">
                    {accountDetails.orders.map((order) => (
                      <div key={order.id} className="border border-gray-200 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-2">
                          <h5 className="font-medium text-gray-900">{order.planTitle}</h5>
                          <span
                            className={`px-2 py-1 text-xs font-semibold rounded-full ${
                              order.status === 'active'
                                ? 'bg-green-100 text-green-800'
                                : order.status === 'pending'
                                ? 'bg-yellow-100 text-yellow-800'
                                : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {order.status}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-sm">
                          <div>
                            <span className="text-gray-500">{isRtl ? 'السعر:' : 'Price:'}</span>
                            <span className="font-medium text-gray-900 ml-2">{order.amountUsdt} USDT</span>
                          </div>
                          <div>
                            <span className="text-gray-500">{isRtl ? 'المدة:' : 'Duration:'}</span>
                            <span className="font-medium text-gray-900 ml-2">
                              {order.durationDays} {isRtl ? 'يوم' : 'days'}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-4">
                    {isRtl ? 'لا توجد طلبات' : 'No orders found'}
                  </p>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-4 border-t border-gray-200">
                {selectedAccount.accountStatus === 'active' && (
                  <button
                    onClick={() => setConfirmAction({ type: 'suspend', account: selectedAccount })}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors"
                  >
                    <Ban className="w-5 h-5" />
                    {isRtl ? 'تعليق الحساب' : 'Suspend Account'}
                  </button>
                )}

                {selectedAccount.accountStatus === 'suspended' && (
                  <button
                    onClick={() => setConfirmAction({ type: 'reactivate', account: selectedAccount })}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  >
                    <Unlock className="w-5 h-5" />
                    {isRtl ? 'إرجاع الحساب' : 'Reactivate Account'}
                  </button>
                )}

                <button
                  onClick={() => setConfirmAction({ type: 'delete', account: selectedAccount })}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  <Trash2 className="w-5 h-5" />
                  {isRtl ? 'فسخ الحساب نهائياً' : 'Delete Account Permanently'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmAction && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <div className="flex items-center gap-3 mb-4">
              {confirmAction.type === 'suspend' && (
                <div className="bg-orange-100 p-3 rounded-full">
                  <Ban className="w-6 h-6 text-orange-600" />
                </div>
              )}
              {confirmAction.type === 'reactivate' && (
                <div className="bg-green-100 p-3 rounded-full">
                  <Unlock className="w-6 h-6 text-green-600" />
                </div>
              )}
              {confirmAction.type === 'delete' && (
                <div className="bg-red-100 p-3 rounded-full">
                  <Trash2 className="w-6 h-6 text-red-600" />
                </div>
              )}
              <h3 className="text-lg font-bold text-gray-900">
                {confirmAction.type === 'suspend' && (isRtl ? 'تأكيد التعليق' : 'Confirm Suspension')}
                {confirmAction.type === 'reactivate' &&
                  (isRtl ? 'تأكيد الإرجاع' : 'Confirm Reactivation')}
                {confirmAction.type === 'delete' && (isRtl ? 'تأكيد الفسخ' : 'Confirm Deletion')}
              </h3>
            </div>

            <p className="text-gray-600 mb-6">
              {confirmAction.type === 'suspend' &&
                (isRtl
                  ? `هل أنت متأكد من تعليق حساب "${confirmAction.account.name}"؟ سيتم منع العميل من تسجيل الدخول وسيظهر له إشعار بالتواصل مع الدعم.`
                  : `Are you sure you want to suspend "${confirmAction.account.name}"'s account? The client will be prevented from logging in and will see a notice to contact support.`)}
              {confirmAction.type === 'reactivate' &&
                (isRtl
                  ? `هل أنت متأكد من إرجاع حساب "${confirmAction.account.name}"؟ سيتمكن العميل من تسجيل الدخول مرة أخرى.`
                  : `Are you sure you want to reactivate "${confirmAction.account.name}"'s account? The client will be able to log in again.`)}
              {confirmAction.type === 'delete' &&
                (isRtl
                  ? `⚠️ هل أنت متأكد من فسخ حساب "${confirmAction.account.name}" نهائياً؟ سيتم حذف الحساب وجميع الطلبات والبيانات المرتبطة به بشكل دائم. هذا الإجراء لا يمكن التراجع عنه!`
                  : `⚠️ Are you sure you want to permanently delete "${confirmAction.account.name}"'s account? The account and all associated orders and data will be permanently deleted. This action cannot be undone!`)}
            </p>

            <div className="flex gap-3">
              <button
                onClick={() => setConfirmAction(null)}
                disabled={actionLoading}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                {isRtl ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                onClick={() => handleAccountAction(confirmAction.type, confirmAction.account)}
                disabled={actionLoading}
                className={`flex-1 px-4 py-2 text-white rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center gap-2 ${
                  confirmAction.type === 'suspend'
                    ? 'bg-orange-600 hover:bg-orange-700'
                    : confirmAction.type === 'reactivate'
                    ? 'bg-green-600 hover:bg-green-700'
                    : 'bg-red-600 hover:bg-red-700'
                }`}
              >
                {actionLoading ? (
                  <RefreshCw className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    {confirmAction.type === 'suspend' && (isRtl ? 'تعليق' : 'Suspend')}
                    {confirmAction.type === 'reactivate' && (isRtl ? 'إرجاع' : 'Reactivate')}
                    {confirmAction.type === 'delete' && (isRtl ? 'فسخ نهائياً' : 'Delete Permanently')}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
