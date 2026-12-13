import { connectDB } from './mongodb';
import { ClientAccount, PendingSubscription, Order } from './models';

// ==================== ACCOUNT AUTO-DELETION SYSTEM ====================

/**
 * Check all client accounts and mark those without active subscriptions for deletion
 * 
 * Rules:
 * 1. If no active subscription exists: mark for deletion after 7 days
 * 2. If pending renewal exists: wait 7 more days before deletion
 * 3. After marked for 7 days: permanently delete account and all data
 */

const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export interface CleanupResult {
  checked: number;
  markedForDeletion: number;
  deleted: number;
  errors: string[];
}

/**
 * Check if client has any active subscription
 */
async function hasActiveSubscription(clientId: string): Promise<boolean> {
  const activeOrder = await Order.findOne({
    userId: clientId,
    status: 'active',
    expiresAt: { $gt: new Date().toISOString() }
  });

  return !!activeOrder;
}

/**
 * Check if client has pending subscription requests
 */
async function hasPendingRequests(clientId: string): Promise<boolean> {
  const pendingRequest = await PendingSubscription.findOne({
    clientAccountId: clientId,
    status: 'pending'
  });

  return !!pendingRequest;
}

/**
 * Delete all client data (account, orders, pending subscriptions, etc.)
 * Also removes from local store.json if present
 */
async function deleteClientData(clientId: string): Promise<void> {
  // ==================== DELETE FROM MONGODB ====================
  
  // Delete all orders
  await Order.deleteMany({ userId: clientId });
  
  // Delete all pending subscriptions
  await PendingSubscription.deleteMany({ clientAccountId: clientId });
  
  // Delete the account itself
  const deletedClient = await ClientAccount.findOne({ id: clientId });
  await ClientAccount.deleteOne({ id: clientId });
  
  console.log(`🗑️  Deleted from MongoDB: ${clientId}`);

  // ==================== DELETE FROM LOCAL STORE.JSON ====================
  
  try {
    // Import store management from server
    // Note: This requires accessing server.ts store, which we'll handle via API or direct import
    const fs = await import('node:fs');
    const path = await import('node:path');
    
    const DATA_DIR = path.resolve(process.cwd(), 'data');
    const STORE_FILE = path.join(DATA_DIR, 'store.json');
    
    if (fs.existsSync(STORE_FILE)) {
      const storeData = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'));
      
      // Find and remove user from store.users if exists
      if (Array.isArray(storeData.users)) {
        const originalLength = storeData.users.length;
        
        // Remove user by matching email or id
        storeData.users = storeData.users.filter((user: any) => {
          // Match by clientId or email
          if (deletedClient) {
            return user.id !== clientId && user.email !== deletedClient.email;
          }
          return user.id !== clientId;
        });
        
        const removedCount = originalLength - storeData.users.length;
        
        if (removedCount > 0) {
          // Remove orders from store
          if (Array.isArray(storeData.orders)) {
            storeData.orders = storeData.orders.filter((order: any) => order.userId !== clientId);
          }
          
          // Remove chats from store
          if (Array.isArray(storeData.chats)) {
            storeData.chats = storeData.chats.filter((chat: any) => chat.userId !== clientId);
          }
          
          // Save updated store
          fs.writeFileSync(STORE_FILE, JSON.stringify(storeData, null, 2), 'utf8');
          console.log(`🗑️  Deleted from store.json: ${clientId} (${removedCount} user(s))`);
        } else {
          console.log(`ℹ️  Client ${clientId} not found in store.json (MongoDB only)`);
        }
      }
    }
  } catch (error) {
    console.error(`⚠️  Error deleting from store.json for ${clientId}:`, error);
    // Don't throw - MongoDB deletion was successful
  }
  
  console.log(`✅ Complete deletion for client: ${clientId}`);
}

/**
 * Main cleanup function - runs periodically
 */
export async function runAccountCleanup(): Promise<CleanupResult> {
  const result: CleanupResult = {
    checked: 0,
    markedForDeletion: 0,
    deleted: 0,
    errors: [],
  };

  try {
    await connectDB();

    const now = new Date();
    const oneWeekAgo = new Date(now.getTime() - ONE_WEEK_MS);

    // Get all client accounts
    const allClients = await ClientAccount.find({});
    result.checked = allClients.length;

    console.log(`🔍 Checking ${allClients.length} client accounts for cleanup...`);

    for (const client of allClients) {
      try {
        // Update subscription check timestamp
        client.lastSubscriptionCheck = now.toISOString();

        // Check if already marked for deletion
        if (client.markedForDeletionAt) {
          const markedDate = new Date(client.markedForDeletionAt);
          const daysSinceMarked = Math.floor((now.getTime() - markedDate.getTime()) / (24 * 60 * 60 * 1000));

          // If marked for more than 7 days: DELETE
          if (daysSinceMarked >= 7) {
            console.log(`⏰ Account ${client.email} marked for ${daysSinceMarked} days - DELETING`);
            await deleteClientData(client.id);
            result.deleted++;
            continue;
          }

          // Check if they got a new subscription while marked
          const hasActive = await hasActiveSubscription(client.id);
          if (hasActive) {
            console.log(`✅ Account ${client.email} got new subscription - unmarking for deletion`);
            client.markedForDeletionAt = undefined;
            client.hasActiveSubscription = true;
            client.accountStatus = 'active';
            await client.save();
            continue;
          }

          // Still marked, waiting for deletion period
          console.log(`⏳ Account ${client.email} still marked (${7 - daysSinceMarked} days remaining)`);
          await client.save();
          continue;
        }

        // Not marked yet - check if should be marked
        const hasActive = await hasActiveSubscription(client.id);
        const hasPending = await hasPendingRequests(client.id);

        if (!hasActive && !hasPending) {
          // No active subscription and no pending requests
          // Check how old is the account
          const accountAge = now.getTime() - new Date(client.createdAt).getTime();

          if (accountAge >= ONE_WEEK_MS) {
            // Account is older than 1 week with no subscriptions - MARK FOR DELETION
            console.log(`🔴 Marking account ${client.email} for deletion (no subscriptions for 7+ days)`);
            client.markedForDeletionAt = now.toISOString();
            client.hasActiveSubscription = false;
            await client.save();
            result.markedForDeletion++;
          } else {
            // Account is new, give them more time
            const daysLeft = Math.ceil((ONE_WEEK_MS - accountAge) / (24 * 60 * 60 * 1000));
            console.log(`⏳ New account ${client.email} - ${daysLeft} days left before marking`);
            client.hasActiveSubscription = false;
            await client.save();
          }
        } else if (hasActive) {
          // Has active subscription - all good
          if (!client.hasActiveSubscription) {
            console.log(`✅ Account ${client.email} has active subscription`);
            client.hasActiveSubscription = true;
            client.accountStatus = 'active';
            await client.save();
          }
        } else if (hasPending) {
          // Has pending request - wait for approval
          console.log(`⏳ Account ${client.email} has pending subscription request`);
          await client.save();
        }

      } catch (error) {
        const errorMsg = `Error processing client ${client.email}: ${error}`;
        console.error(errorMsg);
        result.errors.push(errorMsg);
      }
    }

    console.log(`✅ Cleanup completed:`, result);
    return result;

  } catch (error) {
    const errorMsg = `Fatal cleanup error: ${error}`;
    console.error(errorMsg);
    result.errors.push(errorMsg);
    return result;
  }
}

/**
 * Schedule automatic cleanup to run daily at midnight
 */
export function scheduleAccountCleanup(): void {
  console.log('⏰ Scheduling daily account cleanup at midnight...');

  // Calculate milliseconds until next midnight
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);
  const msUntilMidnight = tomorrow.getTime() - now.getTime();

  // Schedule first run at midnight
  setTimeout(() => {
    runAccountCleanup();

    // Then run every 24 hours
    setInterval(() => {
      runAccountCleanup();
    }, 24 * 60 * 60 * 1000);
  }, msUntilMidnight);

  console.log(`✅ Next cleanup scheduled for: ${tomorrow.toISOString()}`);
}

/**
 * Get cleanup status (for admin dashboard)
 */
export async function getCleanupStatus(): Promise<{
  totalAccounts: number;
  activeAccounts: number;
  markedForDeletion: number;
  pendingActivation: number;
  nextCleanupAt: string;
}> {
  try {
    await connectDB();

    const totalAccounts = await ClientAccount.countDocuments({});
    const activeAccounts = await ClientAccount.countDocuments({ hasActiveSubscription: true });
    const markedForDeletion = await ClientAccount.countDocuments({ markedForDeletionAt: { $exists: true } });
    const pendingActivation = await ClientAccount.countDocuments({ accountStatus: 'pending_activation' });

    // Calculate next midnight
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);

    return {
      totalAccounts,
      activeAccounts,
      markedForDeletion,
      pendingActivation,
      nextCleanupAt: tomorrow.toISOString(),
    };
  } catch (error) {
    console.error('Error getting cleanup status:', error);
    throw error;
  }
}

/**
 * Manually trigger cleanup (for testing or admin action)
 */
export async function triggerManualCleanup(): Promise<CleanupResult> {
  console.log('🔧 Manual cleanup triggered by admin');
  return runAccountCleanup();
}
